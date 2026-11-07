import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { CATALOG, CATALOG_VERSION } from './catalog';
import { Product, Recipe, emptyNutrition, newId } from './types';
import { parseLegacyAmount } from './units';

const RECIPES_KEY = 'recipes_book/v1';
const PRODUCTS_KEY = 'recipes_book/products/v1';
const CATALOG_KEY = 'recipes_book/catalog-version';
const API_KEY = 'anthropic_api_key';

const catalogId = (name: string) => CATALOG.find((p) => p.name.startsWith(name))!.id;

const sampleRecipe: Recipe = {
  id: newId(),
  title: 'Classic Pancakes',
  category: 'Breakfast',
  language: 'en',
  servings: 4,
  ingredients: [
    { id: newId(), quantity: 190, unit: 'g', name: 'Flour', productId: catalogId('White flour') },
    { id: newId(), quantity: 300, unit: 'ml', name: 'Milk', productId: catalogId('Milk 3%') },
    { id: newId(), quantity: 1, unit: 'pcs', name: 'Egg', productId: catalogId('Egg L') },
    { id: newId(), quantity: 45, unit: 'g', name: 'Melted butter', productId: catalogId('Butter') },
    { id: newId(), quantity: 1, unit: 'tbsp', name: 'Sugar', productId: catalogId('White sugar') },
    { id: newId(), quantity: 1, unit: 'tbsp', name: 'Baking powder', productId: catalogId('Baking powder') },
    { id: newId(), quantity: 1, unit: 'pinch', name: 'Salt', productId: catalogId('Salt') },
  ],
  sections: [
    {
      id: newId(),
      title: 'Batter',
      steps: [
        'Whisk the flour, sugar, baking powder and salt in a large bowl.',
        'In another bowl, whisk the milk, egg and melted butter.',
        'Pour the wet ingredients into the dry ones and stir until just combined.',
      ],
    },
    {
      id: newId(),
      title: 'Cooking',
      steps: [
        'Heat a lightly oiled pan over medium heat and pour ¼ cup of batter per pancake.',
        'Cook until bubbles form, flip, and cook until golden.',
      ],
    },
  ],
  sourceLink: '',
  notes: 'Example recipe — edit or delete it anytime.',
  cookLog: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

// Fills in fields added in later versions of the app
export function normalizeRecipe(r: any): Recipe {
  const { steps, ...rest } = r;
  return {
    ...rest,
    language: r.language ?? 'en',
    servings: r.servings ?? 1,
    sections: r.sections ?? [{ id: newId(), title: '', steps: steps ?? [] }],
    cookLog: r.cookLog ?? [],
    ingredients: (r.ingredients ?? []).map((i: any) => {
      if (i.quantity !== undefined) return { productId: null, ...i };
      const { quantity, unit, leftover } = parseLegacyAmount(i.amount ?? '');
      return {
        id: i.id,
        name: leftover ? `${i.name} (${leftover})` : i.name,
        quantity,
        unit,
        productId: null,
      };
    }),
  };
}

export async function loadRecipes(): Promise<Recipe[]> {
  const raw = await AsyncStorage.getItem(RECIPES_KEY);
  if (raw === null) {
    // First launch: start with an example so the book isn't empty
    await saveRecipes([sampleRecipe]);
    return [sampleRecipe];
  }
  try {
    return (JSON.parse(raw) as any[]).map(normalizeRecipe);
  } catch {
    return [];
  }
}

export async function saveRecipes(recipes: Recipe[]): Promise<void> {
  await AsyncStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
}

export async function loadProducts(): Promise<Product[]> {
  const raw = await AsyncStorage.getItem(PRODUCTS_KEY);
  let products: Product[] = [];
  try {
    products = raw
      ? (JSON.parse(raw) as Product[]).map((p) => ({
          ...p,
          nutrition: { ...emptyNutrition(), ...p.nutrition },
        }))
      : [];
  } catch {
    products = [];
  }

  // Bring in the built-in ingredient list when it's new or updated. Items the
  // user edited are kept as they are, and items they deleted don't come back.
  const seenVersion = Number(await AsyncStorage.getItem(CATALOG_KEY)) || 0;
  if (seenVersion < CATALOG_VERSION) {
    const catalogById = new Map(CATALOG.map((p) => [p.id, p]));
    const ids = new Set(products.map((p) => p.id));
    products = products.map((p) =>
      catalogById.has(p.id) && p.updatedAt === 0 ? catalogById.get(p.id)! : p,
    );
    if (seenVersion === 0) {
      products = [...products, ...CATALOG.filter((p) => !ids.has(p.id))];
    }
    await saveProducts(products);
    await AsyncStorage.setItem(CATALOG_KEY, String(CATALOG_VERSION));
  }
  return products;
}

export async function saveProducts(products: Product[]): Promise<void> {
  await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

// An unfinished cooking session, saved per recipe so it survives closing the app
export type CookSession = {
  factor: number;
  scaledBy: { name: string; amount: string } | null;
  ingredients: string[]; // checked ingredient ids
  steps: string[]; // checked steps, as "section-step" indexes
  have: string[]; // shopping list: ingredient ids already at home
  products: Record<string, string | null>; // ingredient id → product used this time
};

const sessionKey = (recipeId: string) => `recipes_book/session/${recipeId}`;

export async function loadSession(recipeId: string): Promise<CookSession | null> {
  try {
    const raw = await AsyncStorage.getItem(sessionKey(recipeId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const saveSession = (recipeId: string, session: CookSession) =>
  AsyncStorage.setItem(sessionKey(recipeId), JSON.stringify(session));

export const clearSession = (recipeId: string) => AsyncStorage.removeItem(sessionKey(recipeId));

// SecureStore is not available in a browser; there the key stays in this browser's storage
export const getApiKey = () =>
  Platform.OS === 'web' ? AsyncStorage.getItem(API_KEY) : SecureStore.getItemAsync(API_KEY);

export const setApiKey = (key: string) => {
  if (Platform.OS === 'web') {
    return key ? AsyncStorage.setItem(API_KEY, key) : AsyncStorage.removeItem(API_KEY);
  }
  return key ? SecureStore.setItemAsync(API_KEY, key) : SecureStore.deleteItemAsync(API_KEY);
};

// Asks the browser not to clear the app's data when the phone is low on space
export function requestPersistentStorage() {
  if (Platform.OS === 'web') navigator.storage?.persist?.().catch(() => {});
}

// Preferred measuring system on recipe pages (as written / grams / cups / lb & oz)
// Ingredient names the user typed that aren't in the built-in list, offered as suggestions
const CUSTOM_NAMES_KEY = 'recipes_book/custom-names';

export async function loadCustomNames(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_NAMES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const saveCustomNames = (names: string[]) =>
  AsyncStorage.setItem(CUSTOM_NAMES_KEY, JSON.stringify(names));

const UNIT_SYSTEM_KEY = 'recipes_book/unit-system';

export async function loadUnitSystem(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(UNIT_SYSTEM_KEY)) ?? 'original';
  } catch {
    return 'original';
  }
}

export const saveUnitSystem = (system: string) => AsyncStorage.setItem(UNIT_SYSTEM_KEY, system);
