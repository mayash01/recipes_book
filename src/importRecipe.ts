import Anthropic from '@anthropic-ai/sdk';
import { friendlyError } from './scan';
import { Ingredient, InstructionSection, Language, Product, newId } from './types';
import { UNITS } from './units';

export type ImportedRecipe = {
  title: string;
  language: Language;
  category: string;
  servings: number;
  ingredients: Ingredient[];
  sections: InstructionSection[];
  notes: string;
};

const num = { anyOf: [{ type: 'number' }, { type: 'null' }] };

const RECIPE_SCHEMA = {
  type: 'object',
  properties: {
    found: { type: 'boolean' },
    title: { type: 'string' },
    language: { type: 'string', enum: ['en', 'he'] },
    category: { type: 'string' },
    servings: num,
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          quantity: num,
          unit: { type: 'string', enum: UNITS.map((u) => u.key) },
          product_id: { type: 'string' },
        },
        required: ['name', 'quantity', 'unit', 'product_id'],
        additionalProperties: false,
      },
    },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          steps: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'steps'],
        additionalProperties: false,
      },
    },
    notes: { type: 'string' },
  },
  required: ['found', 'title', 'language', 'category', 'servings', 'ingredients', 'sections', 'notes'],
  additionalProperties: false,
};

function buildPrompt(url: string, categories: string[], products: Product[]) {
  const productLines = products
    .map((p) => `${p.id} | ${p.name}${p.brand ? ` | ${p.brand}` : ''}`)
    .join('\n');
  return `Fetch this web page and extract the recipe on it: ${url}

Rules:
- Keep the recipe in its original language. Set "language" to "he" if it is in Hebrew, otherwise "en".
- "category": pick the best fit from this list, or write a short new one if none fits: ${categories.join(', ')}.
- "servings": the number of servings or portions if stated, otherwise your best estimate. Use null only if there is no way to tell.
- Ingredients: split each line into a numeric "quantity" (convert fractions such as ½ to 0.5; null if there is no amount, e.g. "salt to taste"), a "unit", and the ingredient "name" (without the amount).
  Units: g, kg, lb (pound), oz (ounce), ml, l (liter), cup, tbsp (tablespoon / כף), tsp (teaspoon / כפית), pcs (pieces / יחידות), pinch, or "" for no unit. Keep the units the page uses; don't convert them.
  Keep useful details in the name, e.g. "onion, finely chopped".
- "product_id": if the ingredient matches one of the user's saved products below, give its id; otherwise an empty string. Prefer generic matches over guessing a specific brand.
- "sections": the instructions, one step per item, without numbering. If the page splits the method into named parts (e.g. dough and filling), make one section per part with its name as "title"; otherwise use a single section with an empty title.
- "notes": short tips from the page that are not steps (optional, may be empty).
- If the page has no recipe or cannot be opened, set "found" to false and leave the other fields empty.

The user's saved products (id | name | brand):
${productLines}`;
}

export async function importRecipeFromUrl(
  url: string,
  apiKey: string,
  categories: string[],
  products: Product[],
): Promise<ImportedRecipe> {
  // The key belongs to the app's owner and is stored only on their own phone
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const messages: any[] = [{ role: 'user', content: buildPrompt(url, categories, products) }];

  let response;
  try {
    // Fetching runs on Anthropic's side; a long fetch can pause, so resume a few times
    for (let attempt = 0; attempt < 4; attempt++) {
      response = await client.beta.messages.create({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        tools: [{ type: 'web_fetch_20260209', name: 'web_fetch', max_uses: 3 }],
        output_config: {
          effort: 'medium',
          format: { type: 'json_schema', schema: RECIPE_SCHEMA },
        },
        messages,
      } as any);
      if (response.stop_reason !== 'pause_turn') break;
      messages.splice(1, messages.length - 1, { role: 'assistant', content: response.content });
    }
  } catch (error) {
    throw new Error(friendlyError(error));
  }

  if (!response || response.stop_reason === 'refusal') {
    throw new Error('This page could not be processed.');
  }
  const textBlocks = response.content.filter((b) => b.type === 'text');
  const last = textBlocks[textBlocks.length - 1];
  if (!last || last.type !== 'text') {
    throw new Error('No recipe was found on this page.');
  }

  let data;
  try {
    data = JSON.parse(last.text);
  } catch {
    throw new Error('The recipe on this page could not be read.');
  }
  if (!data.found || !data.title) {
    throw new Error(
      'No recipe was found on this page. Some sites block automatic reading — in that case, copy the recipe in by hand.',
    );
  }

  const productIds = new Set(products.map((p) => p.id));
  return {
    title: data.title,
    language: data.language === 'he' ? 'he' : 'en',
    category: data.category ?? '',
    servings: data.servings && data.servings > 0 ? Math.round(data.servings) : 4,
    ingredients: (data.ingredients ?? []).map((i: any) => ({
      id: newId(),
      name: i.name,
      quantity: typeof i.quantity === 'number' ? i.quantity : null,
      unit: i.unit ?? '',
      productId: productIds.has(i.product_id) ? i.product_id : null,
    })),
    sections: (data.sections ?? [])
      .map((s: any) => ({ id: newId(), title: s.title ?? '', steps: s.steps ?? [] }))
      .filter((s: InstructionSection) => s.steps.length > 0),
    notes: data.notes ?? '',
  };
}
