export type Language = 'en' | 'he';

export type Ingredient = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string;
  // The exact product used (e.g. a specific brand of cream), for nutrition
  productId: string | null;
};

export type Recipe = {
  id: string;
  title: string;
  category: string;
  language: Language;
  servings: number;
  ingredients: Ingredient[];
  // Instructions, optionally split into named parts (e.g. "Dough", "Filling")
  sections: InstructionSection[];
  sourceLink: string;
  notes: string;
  // Notes saved each time the recipe was cooked
  cookLog: CookEntry[];
  createdAt: number;
  updatedAt: number;
};

export type InstructionSection = {
  id: string;
  title: string;
  steps: string[];
};

export type CookEntry = {
  id: string;
  date: number;
  servings: number;
  notes: string;
};

export const NUTRIENTS = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'saturatedFat', label: 'Saturated fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
] as const;

export type NutrientKey = (typeof NUTRIENTS)[number]['key'];
export type Nutrition = Record<NutrientKey, number | null>;

export type Product = {
  id: string;
  name: string;
  brand: string;
  // Section in the Ingredients list; products you add yourself have none
  group?: string;
  notes: string;
  // Nutrition values are per 100 g or per 100 ml
  basis: 'g' | 'ml';
  // Weight of one piece, so "2 pcs" can be converted to grams
  gramsPerUnit: number | null;
  // Weight of one cup, to convert between grams and cups
  gramsPerCup?: number | null;
  nutrition: Nutrition;
  createdAt: number;
  updatedAt: number;
};

export const DEFAULT_CATEGORIES = [
  'Breakfast',
  'Main Dishes',
  'Soups',
  'Salads',
  'Sides',
  'Baking',
  'Desserts',
  'Drinks',
];

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const emptyNutrition = (): Nutrition => ({
  calories: null,
  protein: null,
  carbs: null,
  sugar: null,
  fat: null,
  saturatedFat: null,
  fiber: null,
  sodium: null,
});

export const emptyIngredient = (): Ingredient => ({
  id: newId(),
  name: '',
  quantity: null,
  unit: 'g',
  productId: null,
});

export const emptyRecipe = (): Recipe => ({
  id: newId(),
  title: '',
  category: '',
  language: 'en',
  servings: 4,
  ingredients: [emptyIngredient()],
  sections: [{ id: newId(), title: '', steps: [''] }],
  sourceLink: '',
  notes: '',
  cookLog: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

export const emptyProduct = (name = ''): Product => ({
  id: newId(),
  name,
  brand: '',
  notes: '',
  basis: 'g',
  gramsPerUnit: null,
  gramsPerCup: null,
  nutrition: emptyNutrition(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
});
