import { CATALOG } from './catalog';
import { hasHebrew } from './direction';
import { Ingredient, Product } from './types';

export type IngredientName = { en: string; he: string };

// "Sweet cream 32% (שמנת מתוקה 32%)" → { en: "Sweet cream 32%", he: "שמנת מתוקה 32%" }
export function nameParts(name: string): IngredientName {
  const match = name.match(/^(.*?)\s*\((.+)\)\s*$/);
  return match ? { en: match[1], he: match[2] } : { en: name, he: '' };
}

// Plain ingredient names (no brands) suggested while typing a recipe
const EXTRA_NAMES: IngredientName[] = [
  { en: 'Water', he: 'מים' },
  { en: 'Beef', he: 'בשר בקר' },
  { en: 'Chicken', he: 'עוף' },
  { en: 'Cream', he: 'שמנת' },
  { en: 'Cheese', he: 'גבינה' },
  { en: 'Sugar', he: 'סוכר' },
  { en: 'Flour', he: 'קמח' },
  { en: 'Oil', he: 'שמן' },
  { en: 'Rice', he: 'אורז' },
  { en: 'Lemon', he: 'לימון' },
  { en: 'Vanilla extract', he: 'תמצית וניל' },
  { en: 'Chocolate chips', he: 'שוקולד צ׳יפס' },
  { en: 'Fresh dill', he: 'שמיר' },
  { en: 'Fresh basil', he: 'בזיליקום' },
  { en: 'Ginger', he: 'ג׳ינג׳ר' },
  { en: 'Chili pepper', he: 'פלפל חריף' },
];

export const INGREDIENT_NAMES: IngredientName[] = (() => {
  const seen = new Set<string>();
  const list: IngredientName[] = [];
  for (const item of [...EXTRA_NAMES, ...CATALOG.map((p) => nameParts(p.name))]) {
    const key = item.en.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(item);
    }
  }
  return list;
})();

const customName = (name: string): IngredientName => ({ en: name, he: hasHebrew(name) ? name : '' });

// Names the user typed that are in neither the built-in list nor their products
export function newNames(names: string[], products: Product[], known: string[]): string[] {
  const seen = new Set(
    [
      ...INGREDIENT_NAMES.flatMap((n) => [n.en, n.he]),
      ...products.flatMap((p) => Object.values(nameParts(p.name))),
      ...known,
    ]
      .filter(Boolean)
      .map((n) => n.toLowerCase()),
  );
  const result: string[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      result.push(name);
    }
  }
  return result;
}

export function suggestNames(
  text: string,
  extra: Product[] = [],
  custom: string[] = [],
  limit = 6,
): IngredientName[] {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const mine = [
    ...custom.map(customName),
    ...extra.filter((p) => !p.group).map((p) => nameParts(p.name)),
  ];
  const all = [...mine, ...INGREDIENT_NAMES];
  const starts = all.filter((n) => n.en.toLowerCase().startsWith(q) || n.he.startsWith(q));
  const contains = all.filter(
    (n) => !starts.includes(n) && (n.en.toLowerCase().includes(q) || n.he.includes(q)),
  );
  return [...starts, ...contains].filter((n) => n.en.toLowerCase() !== q && n.he !== q).slice(0, limit);
}

// The product to count an ingredient with: the one last used, otherwise a product
// whose name matches the ingredient's name exactly
export function resolveProductId(ing: Ingredient, products: Product[]): string | null {
  if (ing.productId && products.some((p) => p.id === ing.productId)) return ing.productId;
  const name = ing.name.trim().toLowerCase();
  if (!name) return null;
  const match = products.find((p) => {
    const parts = nameParts(p.name);
    return parts.en.toLowerCase() === name || parts.he === name;
  });
  return match?.id ?? null;
}
