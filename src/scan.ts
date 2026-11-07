import Anthropic from '@anthropic-ai/sdk';
import { Nutrition } from './types';

export type ScannedLabel = {
  name: string;
  brand: string;
  basis: 'g' | 'ml';
  nutrition: Nutrition;
};

const num = { anyOf: [{ type: 'number' }, { type: 'null' }] };

const LABEL_SCHEMA = {
  type: 'object',
  properties: {
    product_name: { type: 'string' },
    brand: { type: 'string' },
    basis: { type: 'string', enum: ['100g', '100ml'] },
    calories_kcal: num,
    protein_g: num,
    carbs_g: num,
    sugar_g: num,
    fat_g: num,
    saturated_fat_g: num,
    fiber_g: num,
    sodium_mg: num,
  },
  required: [
    'product_name', 'brand', 'basis', 'calories_kcal', 'protein_g', 'carbs_g',
    'sugar_g', 'fat_g', 'saturated_fat_g', 'fiber_g', 'sodium_mg',
  ],
  additionalProperties: false,
};

const PROMPT = `This photo shows a food product, usually its nutrition facts table. The label may be in Hebrew, English or another language.

Extract the nutrition values per 100 g (or per 100 ml for liquids — use the basis the label uses).
- If the label only gives values per serving, convert them to per 100 g/ml using the stated serving size.
- Energy must be in kcal. If only kJ is shown, divide by 4.184.
- Sodium must be in mg. If only salt is given, sodium = salt × 400 (mg per g of salt).
- "Carbs" means total carbohydrates; "sugar" is the "of which sugars" line.
- Use null for any value that is not visible on the label. Do not guess.
- product_name and brand: copy them as written on the package, in their original language. Use an empty string if not visible.`;

export function friendlyError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) {
    return 'Your API key was rejected. Check it in Settings.';
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return 'This API key is not allowed to use the model. Check your Anthropic account.';
  }
  if (error instanceof Anthropic.RateLimitError) {
    return 'Too many requests right now. Please wait a moment and try again.';
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return 'Could not reach the server. Check your internet connection.';
  }
  if (error instanceof Anthropic.APIError) {
    return `The scan failed (error ${error.status}). Please try again.`;
  }
  return error instanceof Error ? error.message : 'Unknown error';
}

export async function scanNutritionLabel(
  imageBase64: string,
  apiKey: string,
): Promise<ScannedLabel> {
  // The key belongs to the app's owner and is stored only on their own phone
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  let response;
  try {
    response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: LABEL_SCHEMA },
      },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 },
            },
            { type: 'text', text: PROMPT },
          ],
        },
      ],
    } as any);
  } catch (error) {
    throw new Error(friendlyError(error));
  }

  if (response.stop_reason === 'refusal') {
    throw new Error('This photo could not be processed. Try another photo.');
  }
  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No nutrition values were found in the photo.');
  }

  const data = JSON.parse(textBlock.text);
  return {
    name: data.product_name ?? '',
    brand: data.brand ?? '',
    basis: data.basis === '100ml' ? 'ml' : 'g',
    nutrition: {
      calories: data.calories_kcal,
      protein: data.protein_g,
      carbs: data.carbs_g,
      sugar: data.sugar_g,
      fat: data.fat_g,
      saturatedFat: data.saturated_fat_g,
      fiber: data.fiber_g,
      sodium: data.sodium_mg,
    },
  };
}
