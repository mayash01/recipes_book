import { createWorker } from 'tesseract.js';
import { hasHebrew } from './direction';
import { ScannedLabel } from './scan';
import { Nutrition, emptyNutrition } from './types';

// Free label scanning: Tesseract (open-source OCR) reads the photo on the phone itself,
// then the nutrition rows are picked out. The first scan downloads the Hebrew + English
// reading data (a few MB); after that it's cached.

type Rule = { key: keyof Nutrition | 'salt'; words: RegExp; skip?: RegExp; max: number };

// Order matters: "of which saturated fat" must be caught before "fat",
// "of which sugars" before "carbohydrates"
const RULES: Rule[] = [
  { key: 'saturatedFat', words: /רווי|saturat/i, max: 100 },
  { key: 'sugar', words: /סוכר|sugar/i, skip: /כוהל|alcohol|polyol/i, max: 100 },
  { key: 'fiber', words: /סיבים|fib(er|re)/i, max: 100 },
  { key: 'sodium', words: /נתרן|sodium/i, max: 40000 },
  { key: 'salt', words: /מלח|\bsalt\b/i, max: 100 },
  { key: 'carbs', words: /פחמימ|carbohydrat/i, max: 100 },
  { key: 'protein', words: /חלבו|protein/i, max: 100 },
  { key: 'fat', words: /שומ|\bfat\b|lipid/i, skip: /טראנס|trans|כולסטרול|cholesterol/i, max: 100 },
  { key: 'calories', words: /אנרגי|קלורי|energy|calori|kcal|קק"?ל/i, max: 900 },
];

// One row of the nutrition table
export type LabelRow = {
  label: string;
  // In reading order, so the first one is the "per 100 g" column
  numbers: number[];
  // The number written right before "kcal", if any
  kcal: number | null;
};

const toNumber = (s: string) => parseFloat(s.replace(',', '.').replace(/^</, ''));
const isNumber = (s: string) => /^<?\d+(?:[.,]\d+)?[a-zמג"']*$/i.test(s);

export function parseLabelRows(rows: LabelRow[], fullText: string) {
  const nutrition = emptyNutrition();
  let salt: number | null = null;

  for (const row of rows) {
    const label = row.label.replace(/[״“”]/g, '"');
    const rule = RULES.find((r) => r.words.test(label) && !r.skip?.test(label));
    if (!rule) continue;
    let value = row.numbers[0] ?? null;
    if (rule.key === 'calories') {
      if (row.kcal !== null) value = row.kcal;
      // Only kilojoules on this row
      else if (value !== null && /kj|קילו\s*ג/i.test(label) && !/kcal|קלורי|קק"?ל/i.test(label)) {
        value = Math.round(value / 4.184);
      }
    }
    if (value === null || value > rule.max) continue;
    if (rule.key === 'salt') salt ??= value;
    else if (nutrition[rule.key] === null) nutrition[rule.key] = value;
  }
  // Salt (g) → sodium (mg)
  if (nutrition.sodium === null && salt !== null) nutrition.sodium = Math.round(salt * 400);
  fixMissedDecimals(nutrition);

  const found = Object.values(nutrition).filter((v) => v !== null).length;
  const basis: 'g' | 'ml' = /100\s*(מ["״]?ל|ml)/i.test(fullText) ? 'ml' : 'g';
  const label: ScannedLabel = { name: '', brand: '', basis, nutrition };
  return { label, found };
}

// OCR often misses a small decimal point ("9.5" read as "95"). Calories should be about
// 4 × protein + 4 × carbs + 9 × fat, so try putting the point back where that fits better.
function fixMissedDecimals(n: Nutrition) {
  const { calories, protein, carbs, fat } = n;
  if (calories && protein !== null && carbs !== null && fat !== null) {
    const options = (v: number) => (v >= 10 && Number.isInteger(v) ? [v, v / 10] : [v]);
    let best = { error: Infinity, protein, carbs, fat };
    for (const p of options(protein))
      for (const c of options(carbs))
        for (const f of options(fat)) {
          const error = Math.abs(4 * p + 4 * c + 9 * f - calories);
          if (error < best.error) best = { error, protein: p, carbs: c, fat: f };
        }
    if (best.error <= calories * 0.2) {
      n.protein = best.protein;
      n.carbs = best.carbs;
      n.fat = best.fat;
    }
  }
  // "Of which" lines can't be more than their total
  if (n.saturatedFat !== null && n.fat !== null && n.saturatedFat > n.fat) n.saturatedFat /= 10;
  if (n.sugar !== null && n.carbs !== null && n.sugar > n.carbs) n.sugar /= 10;
}

// For plain text: one table row per line
export function parseLabelText(text: string) {
  const rows = text.split('\n').map((line) => {
    const kcal = line.match(/(\d+(?:[.,]\d+)?)\s*kcal/i);
    return {
      label: line,
      numbers: (line.match(/\d+(?:[.,]\d+)?/g) ?? []).map(toNumber),
      kcal: kcal ? toNumber(kcal[1]) : null,
    };
  });
  return parseLabelRows(rows, text);
}

type Word = { text: string; x: number; y: number; height: number };

function wordsOf(data: any): Word[] {
  return (data.blocks ?? []).flatMap((b: any) =>
    b.paragraphs.flatMap((p: any) =>
      p.lines.flatMap((l: any) =>
        l.words.map((w: any) => ({
          text: w.text.trim(),
          x: (w.bbox.x0 + w.bbox.x1) / 2,
          y: (w.bbox.y0 + w.bbox.y1) / 2,
          height: w.bbox.y1 - w.bbox.y0,
        })),
      ),
    ),
  );
}

// Groups words into table rows by their height on the photo
function toRows(words: Word[]): LabelRow[] {
  const heights = words.map((w) => w.height).sort((a, b) => a - b);
  const tolerance = (heights[Math.floor(heights.length / 2)] ?? 20) * 0.6;
  const groups: Word[][] = [];
  for (const word of [...words].sort((a, b) => a.y - b.y)) {
    const group = groups.find((g) => Math.abs(g[0].y - word.y) <= tolerance);
    if (group) group.push(word);
    else groups.push([word]);
  }

  return groups.map((group) => {
    const ltr = group.sort((a, b) => a.x - b.x);
    const labelWords = ltr.filter((w) => !isNumber(w.text));
    const rtl = hasHebrew(labelWords.map((w) => w.text).join(' '));
    const numbers = ltr.filter((w) => isNumber(w.text));
    // Hebrew tables are read right to left, so the per-100 g column is the rightmost number
    if (rtl) numbers.reverse();
    const kcalIndex = ltr.findIndex((w) => /kcal/i.test(w.text));
    const beforeKcal = kcalIndex > 0 ? ltr[kcalIndex - 1] : null;
    return {
      label: (rtl ? [...labelWords].reverse() : labelWords).map((w) => w.text).join(' '),
      numbers: numbers.map((w) => toNumber(w.text)),
      kcal: beforeKcal && isNumber(beforeKcal.text) ? toNumber(beforeKcal.text) : null,
    };
  });
}

export async function scanLabelFree(image: string) {
  // The Hebrew model reads the row names; the English one reads digits far more reliably
  const hebrew = await createWorker(['heb', 'eng']);
  const english = await createWorker('eng');
  try {
    // "Sparse text" mode reads each table cell separately instead of merging columns
    await hebrew.setParameters({ tessedit_pageseg_mode: '11' as any });
    await english.setParameters({ tessedit_pageseg_mode: '11' as any });
    const [names, digits] = await Promise.all([
      hebrew.recognize(image, {}, { blocks: true, text: true }),
      english.recognize(image, {}, { blocks: true }),
    ]);
    const words = [
      ...wordsOf(names.data).filter((w) => w.text && !isNumber(w.text)),
      ...wordsOf(digits.data).filter((w) => isNumber(w.text)),
    ];
    return parseLabelRows(toRows(words), names.data.text);
  } finally {
    await Promise.all([hebrew.terminate(), english.terminate()]);
  }
}
