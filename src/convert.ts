import { Language, Product } from './types';
import { VOLUME_UNITS, WEIGHT_UNITS, displayAmount, unitGrams } from './units';

export type UnitSystem = 'original' | 'metric' | 'cups' | 'imperial';

export const UNIT_SYSTEMS: { key: UnitSystem; label: string }[] = [
  { key: 'original', label: 'As written' },
  { key: 'metric', label: 'Grams' },
  { key: 'cups', label: 'Cups' },
  { key: 'imperial', label: 'lb & oz' },
];

const ML_PER_CUP = 240;

// Typical weight of one cup, for ingredients that aren't linked to a product
const CUP_WEIGHTS: [RegExp, number][] = [
  [/powdered sugar|icing sugar|אבקת סוכר/i, 120],
  [/brown sugar|סוכר חום/i, 220],
  [/sugar|סוכר/i, 200],
  [/corn ?starch|קורנפלור/i, 128],
  [/flour|קמח/i, 125],
  [/cocoa|קקאו/i, 85],
  [/oats|שיבולת/i, 90],
  [/rice|אורז/i, 185],
  [/butter|חמאה/i, 227],
  [/oil|שמן/i, 218],
  [/honey|דבש/i, 340],
  [/milk|חלב/i, 245],
  [/cream|שמנת/i, 240],
  [/yogurt|יוגורט/i, 245],
  [/water|מים/i, 240],
];

export function cupWeight(name: string, product?: Product): number | null {
  if (product?.gramsPerCup) return product.gramsPerCup;
  return CUP_WEIGHTS.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}

type Converted = { quantity: number; unit: string; approx: boolean };

// Cups for larger amounts, spoons for small ones
function toSpoons(ml: number, approx: boolean): Converted {
  if (ml >= ML_PER_CUP / 4) return { quantity: ml / ML_PER_CUP, unit: 'cup', approx };
  if (ml >= 15) return { quantity: ml / 15, unit: 'tbsp', approx };
  return { quantity: ml / 5, unit: 'tsp', approx };
}

function toLbOz(grams: number, approx: boolean): Converted {
  if (grams >= 453.6) return { quantity: grams / 453.6, unit: 'lb', approx };
  return { quantity: grams / 28.35, unit: 'oz', approx };
}

// Converts an amount to another measuring system. Weight ↔ volume needs the
// ingredient's cup weight; returns null when there's nothing sensible to convert to.
export function convertAmount(
  quantity: number,
  unit: string,
  system: UnitSystem,
  gramsPerCup: number | null,
): Converted | null {
  const isWeight = WEIGHT_UNITS.includes(unit);
  const isVolume = VOLUME_UNITS.includes(unit);
  if (!isWeight && !isVolume) return null;

  const base = quantity * unitGrams(unit)!; // grams, or ml for volumes
  const grams = isWeight ? base : gramsPerCup ? (base * gramsPerCup) / ML_PER_CUP : null;
  const ml = isVolume ? base : gramsPerCup ? (base * ML_PER_CUP) / gramsPerCup : null;

  switch (system) {
    case 'metric':
      if (grams !== null) return { quantity: grams, unit: 'g', approx: isVolume };
      return { quantity: base, unit: 'ml', approx: false };
    case 'cups':
      return ml !== null ? toSpoons(ml, isWeight) : null;
    case 'imperial':
      if (isWeight) return toLbOz(base, false);
      return toSpoons(base, false);
    default:
      return null;
  }
}

// The same amount in the "other" kind of measure: grams ↔ cups, lb/oz → grams
export function alternateAmount(
  quantity: number,
  unit: string,
  gramsPerCup: number | null,
  language: Language,
): string | null {
  let converted: Converted | null = null;
  if (unit === 'lb' || unit === 'oz') converted = convertAmount(quantity, unit, 'metric', null);
  else if (WEIGHT_UNITS.includes(unit)) converted = convertAmount(quantity, unit, 'cups', gramsPerCup);
  else if (VOLUME_UNITS.includes(unit) && gramsPerCup) {
    converted = convertAmount(quantity, unit, 'metric', gramsPerCup);
  }
  if (!converted) return null;
  return `${converted.approx ? '≈ ' : ''}${displayAmount(converted.quantity, converted.unit, language)}`;
}

export function amountInSystem(
  quantity: number,
  unit: string,
  system: UnitSystem,
  gramsPerCup: number | null,
  language: Language,
): string {
  const converted = system === 'original' ? null : convertAmount(quantity, unit, system, gramsPerCup);
  if (!converted || converted.unit === unit) return displayAmount(quantity, unit, language);
  return `${converted.approx ? '≈ ' : ''}${displayAmount(converted.quantity, converted.unit, language)}`;
}
