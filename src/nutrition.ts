import { Ingredient, NUTRIENTS, Nutrition, Product, Recipe } from './types';
import { UNITS } from './units';

export function ingredientGrams(ing: Ingredient, product?: Product): number | null {
  if (ing.quantity === null) return null;
  if (ing.unit === 'pcs' || ing.unit === '') {
    return product?.gramsPerUnit ? ing.quantity * product.gramsPerUnit : null;
  }
  const unit = UNITS.find((u) => u.key === ing.unit);
  return unit?.grams != null ? ing.quantity * unit.grams : null;
}

export type NutritionResult = {
  total: Nutrition;
  // Weight of the whole recipe, from every ingredient whose weight is known
  totalGrams: number;
  counted: number;
  uncounted: string[];
};

export function computeNutrition(recipe: Recipe, products: Product[]): NutritionResult {
  const total = Object.fromEntries(NUTRIENTS.map((n) => [n.key, 0])) as Nutrition;
  const uncounted: string[] = [];
  let counted = 0;
  let totalGrams = 0;

  for (const ing of recipe.ingredients) {
    const product = products.find((p) => p.id === ing.productId);
    const grams = ingredientGrams(ing, product);
    totalGrams += grams ?? 0;
    if (!product || grams === null) {
      uncounted.push(ing.name);
      continue;
    }
    counted++;
    for (const { key } of NUTRIENTS) {
      total[key] = (total[key] ?? 0) + ((product.nutrition[key] ?? 0) * grams) / 100;
    }
  }
  return { total, totalGrams, counted, uncounted };
}

export function scaleNutrition(n: Nutrition, factor: number): Nutrition {
  return Object.fromEntries(
    NUTRIENTS.map(({ key }) => [key, n[key] === null ? null : n[key]! * factor]),
  ) as Nutrition;
}

export function formatNutrient(value: number | null) {
  if (value === null) return '–';
  return value >= 10 ? String(Math.round(value)) : String(Math.round(value * 10) / 10);
}
