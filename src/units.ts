import { Language } from './types';

type Unit = { key: string; en: string; he: string; grams: number | null };

// `grams` is the approximate weight of one unit (1 ml ≈ 1 g)
export const UNITS: Unit[] = [
  { key: 'g', en: 'g', he: 'גרם', grams: 1 },
  { key: 'kg', en: 'kg', he: 'ק״ג', grams: 1000 },
  { key: 'lb', en: 'lb', he: 'ליברה', grams: 453.6 },
  { key: 'oz', en: 'oz', he: 'אונקיה', grams: 28.35 },
  { key: 'ml', en: 'ml', he: 'מ״ל', grams: 1 },
  { key: 'l', en: 'L', he: 'ליטר', grams: 1000 },
  { key: 'cup', en: 'cup', he: 'כוס', grams: 240 },
  { key: 'tbsp', en: 'tbsp', he: 'כף', grams: 15 },
  { key: 'tsp', en: 'tsp', he: 'כפית', grams: 5 },
  { key: 'pcs', en: 'pcs', he: 'יח׳', grams: null },
  { key: 'pinch', en: 'pinch', he: 'קורט', grams: 0.5 },
  { key: '', en: 'no unit', he: 'ללא', grams: null },
];

export function unitLabel(unit: string, language: Language) {
  const u = UNITS.find((x) => x.key === unit);
  if (!u) return unit;
  if (u.key === '') return '';
  return language === 'he' ? u.he : u.en;
}

export const WEIGHT_UNITS = ['g', 'kg', 'lb', 'oz'];
export const VOLUME_UNITS = ['ml', 'l', 'cup', 'tbsp', 'tsp'];
const UNIT_GROUPS = [WEIGHT_UNITS, VOLUME_UNITS];

export const unitGrams = (unit: string) => UNITS.find((u) => u.key === unit)?.grams ?? null;

// Units the amount can be converted to (e.g. g ↔ kg, ml ↔ cups)
export function compatibleUnits(unit: string): string[] {
  return UNIT_GROUPS.find((group) => group.includes(unit)) ?? [unit];
}

// Ratio between two amounts, e.g. 1 kg vs 500 g → 2
export function amountRatio(
  have: number,
  haveUnit: string,
  original: number,
  originalUnit: string,
): number | null {
  if (original <= 0) return null;
  if (haveUnit === originalUnit) return have / original;
  const a = UNITS.find((u) => u.key === haveUnit)?.grams;
  const b = UNITS.find((u) => u.key === originalUnit)?.grams;
  return a && b ? (have * a) / (original * b) : null;
}

// Shows large metric amounts in the bigger unit: 1500 g → 1½ kg
export function displayAmount(quantity: number, unit: string, language: Language) {
  if (unit === 'g' && quantity >= 1000) return displayAmount(quantity / 1000, 'kg', language);
  if (unit === 'ml' && quantity >= 1000) return displayAmount(quantity / 1000, 'l', language);
  const shown = formatQuantity(quantity);
  const plural = language === 'en' && unit === 'cup' && Number(shown) !== 1 && quantity > 1;
  return `${shown} ${unitLabel(unit, language)}${plural ? 's' : ''}`.trim();
}

const FRACTIONS: Record<string, number> = {
  '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125,
};

// Accepts "2", "1.5", "1,5", "1/2", "1 1/2", "1½", "½"
export function parseQuantity(text: string): number | null {
  let s = text.trim().replace(',', '.');
  if (!s) return null;
  let total = 0;
  for (const [glyph, value] of Object.entries(FRACTIONS)) {
    if (s.includes(glyph)) {
      total += value;
      s = s.replace(glyph, '').trim();
    }
  }
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return total + +mixed[1] + +mixed[2] / +mixed[3];
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) return total + +frac[1] / +frac[2];
  if (!s) return total || null;
  const n = Number(s);
  return Number.isFinite(n) ? total + n : null;
}

const NICE = [
  [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'],
] as const;

export function formatQuantity(n: number): string {
  if (n >= 20) return String(Math.round(n));
  const whole = Math.floor(n);
  const rest = n - whole;
  if (rest < 0.03) return String(whole);
  if (rest > 0.97) return String(whole + 1);
  for (const [value, glyph] of NICE) {
    if (Math.abs(rest - value) < 0.03) return whole ? `${whole}${glyph}` : glyph;
  }
  return String(Math.round(n * 10) / 10);
}

const UNIT_SYNONYMS: Record<string, string> = {
  g: 'g', gr: 'g', gram: 'g', grams: 'g',
  kg: 'kg', ml: 'ml', l: 'l', liter: 'l', litre: 'l',
  lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb', oz: 'oz', ounce: 'oz', ounces: 'oz',
  cup: 'cup', cups: 'cup',
  tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  pinch: 'pinch',
  // Hebrew (quotes are normalized to " and ' first)
  'גרם': 'g', 'גר': 'g', "גר'": 'g', "ג'": 'g', 'ג': 'g',
  'ק"ג': 'kg', 'קג': 'kg', 'קילו': 'kg', 'קילוגרם': 'kg',
  'מ"ל': 'ml', 'מל': 'ml', 'מיליליטר': 'ml', 'ליטר': 'l',
  'כוס': 'cup', 'כוסות': 'cup', 'כף': 'tbsp', 'כפות': 'tbsp', 'כפית': 'tsp', 'כפיות': 'tsp',
  'קורט': 'pinch', 'יחידה': 'pcs', 'יחידות': 'pcs', "יח'": 'pcs',
};

const normalizeQuotes = (s: string) => s.replace(/[״“”]/g, '"').replace(/[׳‘’`]/g, "'");

const QUANTITY_WORDS: Record<string, number> = {
  'חצי': 0.5, 'רבע': 0.25, half: 0.5, a: 1, an: 1,
};

// Splits a written ingredient line ("2 כוסות קמח", "500g ground beef", "½ cup sugar")
// into quantity, unit and name. Ranges ("2-3 eggs") keep the first number.
export function parseIngredientLine(line: string) {
  let rest = normalizeQuotes(line).replace(/^[\s•*·-]+/, '').trim();
  let quantity: number | null = null;

  const match = rest.match(
    /^((?:\d+\s+\d+\/\d+)|(?:\d+\/\d+)|(?:\d*[¼½¾⅓⅔⅛])|(?:\d+(?:[.,]\d+)?))(?:\s*[-–]\s*[\d.,/¼½¾⅓⅔⅛]+)?\s*/,
  );
  if (match) {
    quantity = parseQuantity(match[1]);
    rest = rest.slice(match[0].length);
  } else {
    const word = rest.split(/\s+/)[0]?.toLowerCase();
    if (word && word in QUANTITY_WORDS) {
      quantity = QUANTITY_WORDS[word];
      rest = rest.slice(word.length).trim();
    }
  }

  let unit = '';
  const [first = '', ...others] = rest.split(/\s+/);
  const unitKey = UNIT_SYNONYMS[first.toLowerCase().replace(/\.$/, '')];
  if (unitKey && others.length) {
    unit = unitKey;
    rest = others.join(' ');
  } else if (quantity !== null) {
    unit = 'pcs';
  }
  // "(1/2 כוס) סוכר" → "סוכר (1/2 כוס)": the other measurement goes after the name
  const name = rest
    .replace(/^of\s+/i, '')
    .replace(/^(\([^)]*\))\s*(.+)$/, '$2 $1')
    .trim();
  return { quantity, unit, name: name || line.trim() };
}

// Converts the old free-text amount ("1½ cups") to quantity + unit
export function parseLegacyAmount(amount: string) {
  const match = amount.trim().match(/^([\d.,/\s¼½¾⅓⅔⅛]*)(.*)$/);
  const quantity = match ? parseQuantity(match[1]) : null;
  const word = (match ? match[2] : amount).trim().toLowerCase();
  const unit = UNIT_SYNONYMS[word];
  return {
    quantity,
    unit: unit ?? (quantity !== null && !word ? 'pcs' : ''),
    leftover: unit || !word ? '' : word,
  };
}
