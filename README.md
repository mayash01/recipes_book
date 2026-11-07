# Recipe Book 📖

A mobile recipe book built with React Native + Expo (iPhone and Android).

## Features
- **Recipe book**: all your recipes A–Z, filter by category, search by name / ingredient / notes
- **Add / edit recipes**: plain ingredient names (suggestions appear as you type), quantity + unit,
  instructions split into named parts if you like (e.g. Dough / Filling), servings
- **Source**: a link to where the recipe came from (tap to open) plus notes and comments
- **The recipe page always shows the original recipe**; everything for a specific cook happens in cooking mode
- **Cooking mode** ("Start cooking"): change servings, scale by an ingredient (tap 500 g meat, enter 1 kg),
  check off ingredients and steps, choose the exact **Product** (brand) used for accurate nutrition,
  and a **shopping list** of what you still need to buy. Progress is kept if you leave and come back.
- **Finish cooking**: add notes about what you did differently — they're saved under "Cooking notes" on the recipe
- **Calories & nutrition**: calories, protein, carbs, sugar, fat, saturated fat, fiber and sodium per serving,
  per 100 g or for the whole recipe, from the products you chose
- **Scan nutrition labels** (free): take a photo of a product's nutrition table and the values are filled in.
  Read on the phone with the open-source Tesseract OCR (Hebrew + English); always check the values
- **Import from a link** (free): paste a recipe page's address and the recipe is filled in, read from the
  schema.org recipe data most sites publish. The page is fetched by the app's own small server route
  (`app/api/page+api.ts`, runs on EAS Hosting) because browsers can't read other sites directly
- Optional: with an Anthropic API key in Settings, Claude is used only when the free way can't read a label or site
- **Built-in ingredient list**: ~120 common Israeli ingredients and brands (Tnuva, Tara, Osem, Sugat, Elite, Pereg…)
  with typical nutrition values, grouped by type
- **Hebrew recipes**: the app is in English, but each recipe can be set to עברית for right-to-left text;
  Hebrew is shown in the Rubik font
- Works as an iPhone home-screen web app (free), with backup & restore

## 1. Install the tools (one time, on your Mac)
1. Install **Node.js** (LTS) from https://nodejs.org
2. Open Terminal in this folder and run:
   ```bash
   npm install
   npx expo install --fix
   ```

## 2. Try it on the Mac first (optional)
```bash
npm run web
```
It opens in your browser. To try it on the iPhone, keep it running, make sure the phone is on the same
Wi-Fi, and open `http://<your-mac-ip>:8081` in Safari (find the IP in System Settings → Wi-Fi → Details).

## 3. Put it online for free (EAS Hosting)
```bash
npm install -g eas-cli
eas login                  # free account at https://expo.dev
npm run build:web          # creates the "dist" folder
eas deploy --prod          # uploads it; the first time it asks you to pick a name
```
You get a permanent address like `https://recipes-book.expo.app`.

**To publish an update later**, run `npm run build:web` and `eas deploy --prod` again.
Always keep the same address: the recipes on your phone belong to that address.

## 4. Add it to the iPhone home screen
1. Open the address in **Safari** (it must be Safari).
2. Tap the **Share** button → **Add to Home Screen** → **Add**.
3. Open it from the new icon. It runs full screen, like a regular app, and opens even without internet.

## 5. Turn on label scanning
1. Create an API key at https://console.anthropic.com/settings/keys and add a few dollars of credit
   (each scan costs roughly 1–5 cents).
2. In the app, open **Settings** and paste the key. It is stored only on your phone.

## 6. Back up your recipes
Recipes are saved inside the home-screen app on your phone. In **Settings → Save backup file**, save the
file to Files / iCloud Drive every now and then. **Restore from backup** brings them back (e.g. on a new
phone, or after clearing Safari's data).

## Native app (optional)
The same code still builds as a native app with Expo (`npx expo start` + Expo Go, or `eas build`).

## How calories are calculated
Each ingredient with a chosen product counts `quantity → grams × nutrition per 100 g/ml`.
Use g / ml for precise results. Cups and spoons are approximated (1 cup ≈ 240 ml, 1 tbsp ≈ 15 ml,
1 tsp ≈ 5 ml). For "pcs" (e.g. eggs), set the product's "weight of one piece".

## Project structure
```
App.tsx                          tabs, navigation, saving
app/                             web entry (index, +html head) and api/page+api.ts (page fetcher for import)
src/types.ts                     data model (Recipe, Ingredient, Product, nutrients)
src/units.ts                     units, quantity parsing/formatting
src/nutrition.ts                 nutrition calculation
src/labelOcr.ts                  free nutrition-label scanning (Tesseract OCR)
src/recipePage.ts                free recipe import from a link (schema.org data)
src/scan.ts, src/importRecipe.ts optional Claude backup for both
src/storage.ts                   on-device storage
src/direction.ts                 Hebrew / right-to-left helpers
src/screens/                     recipe list/detail/form, products, settings
src/components/                  chips, stepper, unit & product pickers
```
