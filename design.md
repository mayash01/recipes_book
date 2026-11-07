# Recipe Book — System Design

A personal recipe book that runs as a home-screen web app (PWA) on iPhone. It holds
recipes, a list of ingredients and products with nutrition values, a cooking mode, and
free tools for scanning nutrition labels and importing recipes from links.

This document explains how the app is built, where it runs, where data lives, and how
it is used.

---

## 1. Overview

| Topic | Choice |
|---|---|
| Type | Progressive Web App (PWA), added to the iPhone home screen from Safari |
| Framework | React Native + Expo (SDK 52), rendered for the web with `react-native-web` |
| Language | TypeScript |
| Hosting | EAS Hosting (Expo's hosting service, runs on Cloudflare's edge network) |
| Server code | One small API route (`/api/page`) that fetches recipe web pages |
| Data storage | On the device, in the browser's local storage (via AsyncStorage) |
| Accounts / login | None. No database or user accounts on a server |
| Cost | Free (EAS Hosting free tier, open-source libraries, no paid APIs required) |
| Source code | https://github.com/mayash01/recipes_book |

**Main principle: the data belongs to the phone.** Recipes, products and notes never
leave the device unless the user exports a backup file. The server only serves the app's
files and fetches public recipe pages for import.

---

## 2. Architecture

```mermaid
flowchart LR
  subgraph Phone["iPhone (Safari / home-screen app)"]
    UI["React Native UI<br/>(react-native-web)"]
    SW["Service worker<br/>(offline cache)"]
    LS[("Browser storage<br/>(AsyncStorage → localStorage)")]
    OCR["Tesseract.js<br/>(on-device OCR)"]
    UI <--> LS
    UI --> OCR
    UI <--> SW
  end

  subgraph EAS["EAS Hosting (Cloudflare edge)"]
    Static["Static files<br/>HTML, JS bundle, fonts, icons"]
    API["API route /api/page<br/>(app/api/page+api.ts)"]
  end

  Sites["Recipe websites"]
  CDN["jsDelivr CDN<br/>(OCR engine + language data)"]
  Claude["Anthropic API (optional backup)"]

  SW <--> Static
  UI -- "import: /api/page?url=…" --> API
  API -- "fetch HTML" --> Sites
  OCR -- "first scan only" --> CDN
  UI -. "only if an API key is saved<br/>and the free way fails" .-> Claude
```

### 2.1 Layers

| Layer | Files | Responsibility |
|---|---|---|
| Entry & page shell | `app/_layout.tsx`, `app/index.tsx`, `app/+html.tsx` | Expo Router entry. `+html.tsx` holds the `<head>`: iPhone home-screen tags, manifest, icons, service-worker registration |
| App shell & navigation | `App.tsx` | Loads fonts and data, keeps app state, and switches screens. Navigation is a simple state machine (`Screen` type), not a router |
| Screens | `src/screens/` | Recipe list / detail / form, cooking mode, product list / detail / form, settings |
| Components | `src/components/` | Reusable UI: chips, stepper, pickers, checkbox, shopping list, nutrition panel, typography |
| Domain logic | `src/units.ts`, `src/convert.ts`, `src/nutrition.ts`, `src/ingredientNames.ts`, `src/direction.ts` | Units and conversions, nutrition math, ingredient-name suggestions, Hebrew right-to-left helpers |
| Data | `src/types.ts`, `src/storage.ts`, `src/catalog.ts`, `src/backup.ts` | Data model, on-device storage and migrations, built-in product list, backup/restore |
| Integrations | `src/labelOcr.ts`, `src/recipePage.ts`, `app/api/page+api.ts`, `src/scan.ts`, `src/importRecipe.ts` | Label scanning, recipe import, optional Claude backup |
| Offline | `public/sw.js`, `public/manifest.json` | Service worker cache and PWA manifest |

### 2.2 Screens and navigation

```mermaid
flowchart TD
  Tabs["Bottom tabs: Recipes · Ingredients · Settings"]
  Tabs --> List["Recipe list<br/>search + categories"]
  List --> Detail["Recipe page<br/>(original recipe, read-only)"]
  List --> NewForm["New recipe<br/>(+ import from link)"]
  Detail --> EditForm["Edit recipe"]
  Detail --> Cook["Cooking mode"]
  Cook -- "Finish + notes" --> Detail
  Tabs --> Products["Ingredients list"]
  Products --> Product["Product page"] --> ProductForm["Edit product<br/>(+ scan label)"]
  Tabs --> Settings["Settings<br/>backup, restore, optional API key"]
```

`App.tsx` keeps the current screen in a `Screen` union (`tab`, `detail`, `form`, `cook`,
`product`, `productForm`). `goBack()` decides where "Back" leads. This keeps the app
small and avoids a navigation library for the screens.

---

## 3. Hosting and deployment

| What | Where |
|---|---|
| App files (HTML, JS, fonts, icons, service worker) | EAS Hosting, `dist/client/` |
| Server function (`/api/page`) | EAS Hosting, `dist/server/` (runs as an edge function) |
| Source code | GitHub, `mayash01/recipes_book` |
| OCR engine and Hebrew/English data | Downloaded by the phone from the jsDelivr CDN on first scan, then cached |

**Build and deploy** (from the project folder on the Mac):

```
npm install            # first time / after dependency changes
npm run build:web      # expo export -p web  →  dist/client + dist/server
eas deploy --prod      # upload to EAS Hosting; prints the app's address
```

`app.json` sets `web.output: "server"`. That makes the export include the API route as
well as the static files. After a deploy, the user closes and reopens the home-screen
app to pick up the new version.

**Local development:** `npm run web` starts the Expo dev server at `http://localhost:8081`
(the API route works there too). `npx expo serve` runs the production build locally.

---

## 4. Data and storage

### 4.1 Where the data is stored

All user data is stored **on the phone, in Safari's storage for the app's site**
(AsyncStorage, which uses `localStorage` on the web). At startup the app asks the browser
to keep this storage permanently (`navigator.storage.persist()`), so it isn't cleared
when space runs low.

| Key | Contents |
|---|---|
| `recipes_book/v1` | All recipes (JSON array) |
| `recipes_book/products/v1` | All products: built-in catalog + the user's own |
| `recipes_book/catalog-version` | Version of the built-in catalog last merged in |
| `recipes_book/custom-names` | Ingredient names the user typed that aren't in the built-in list |
| `recipes_book/session/<recipeId>` | An unfinished cooking session for that recipe |
| `recipes_book/unit-system` | Preferred measurement view (as written / grams / cups / lb & oz) |
| `anthropic_api_key` | Optional Anthropic API key (never included in backups) |

The app stores nothing on the server. Only standard hosting request logs exist there:
EAS Hosting records requests, including which recipe links were imported.

### 4.2 Data model (`src/types.ts`)

```mermaid
erDiagram
  RECIPE ||--o{ INGREDIENT : has
  RECIPE ||--o{ INSTRUCTION_SECTION : has
  RECIPE ||--o{ COOK_ENTRY : "cooking notes"
  INGREDIENT }o--o| PRODUCT : "productId (last used)"
  RECIPE {
    string id
    string title
    string category
    string language "en | he"
    number servings
    string sourceLink
    string notes
  }
  INGREDIENT {
    string name "plain name, no brand"
    number quantity
    string unit "g kg lb oz ml l cup tbsp tsp pcs pinch"
    string productId
  }
  INSTRUCTION_SECTION {
    string title "e.g. Dough, Filling"
    string_list steps
  }
  COOK_ENTRY {
    number date
    number servings
    string notes
  }
  PRODUCT {
    string name
    string brand
    string group
    string basis "g | ml"
    number gramsPerUnit
    number gramsPerCup
    object nutrition "per 100 g/ml"
  }
```

- **Recipe** keeps the *original* recipe. Cooking never changes its amounts.
- **Ingredient** has a plain name (e.g. "butter"). The specific product/brand is chosen
  in cooking mode and remembered in `productId` for next time.
- **Product** holds nutrition per 100 g or 100 ml. About 120 common Israeli products
  (Tnuva, Tara, Osem, Sugat, Elite…) come built in (`src/catalog.ts`). Built-in items
  have stable ids, so the list can be updated without losing the user's edits.
- **CookSession** (in `src/storage.ts`) is the state of a cook in progress: the scale
  factor, checked ingredients/steps, shopping-list ticks, and chosen products. It is
  saved after every change, so closing the app doesn't lose progress.

### 4.3 Migrations

`normalizeRecipe()` upgrades recipes saved by older versions: free-text amounts become
quantity + unit, a flat step list becomes a single instruction section, and `cookLog`
is added. Loading products merges in new or updated built-in catalog items, but never
overwrites items the user edited.

### 4.4 Backup and restore

Settings → **Backup** exports `recipe-book-YYYY-MM-DD.json` (recipes + products) through
the iPhone share sheet, so it can be saved to Files, iCloud Drive or sent by mail.
**Restore** merges a backup file into the current data by id. The API key is never
included. Because the data lives only on the phone, regular backups are the user's
protection against losing it.

---

## 5. Main flows

### 5.1 Cooking mode

1. The recipe page always shows the original recipe, plus a **Start cooking** button
   ("Continue cooking" if a session exists).
2. In cooking mode the user can:
   - change servings, or tap an amount to scale everything by how much they have
   - tick ingredients and steps
   - choose the **Product** used for each ingredient
   - open the **Shopping list** tab
3. Nutrition for this cook is calculated live from the chosen products.
4. **Finish** asks for notes. The app adds a cooking-notes entry (date, servings, notes)
   to the recipe, remembers the chosen products, and clears the session.

### 5.2 Nutrition calculation (`src/nutrition.ts`)

For each ingredient with a product:
`grams = quantity × unit weight` (cups/spoons use a typical weight or the product's
"weight of 1 cup"; pieces use "weight of one piece"). Then
`nutrient += product value per 100 g × grams / 100`. Totals are shown per serving, per
100 g of the raw recipe, or for the whole recipe. Ingredients without a product or a
known weight are listed as "not counted".

### 5.3 Import a recipe from a link (free)

```mermaid
sequenceDiagram
  participant U as User
  participant A as App (phone)
  participant S as /api/page (EAS)
  participant W as Recipe website
  U->>A: paste link, tap Import
  A->>S: GET /api/page?url=…
  S->>W: fetch page (as a mobile browser)
  W-->>S: HTML
  S-->>A: HTML
  A->>A: 1. schema.org JSON-LD<br/>2. microdata<br/>3. headings ("מצרכים", "אופן ההכנה"…)
  A-->>U: form filled in, user reviews and saves
```

- Browsers can't read other sites directly (CORS), so the app's own API route fetches
  the page. It only accepts http/https links, returns only HTML, and sends no CORS
  headers, so other websites can't use it from a browser.
- `src/recipePage.ts` reads the recipe in three ways, in order:
  1. the schema.org data most recipe sites publish for Google;
  2. microdata tags;
  3. a fallback that finds ingredient and method headings. When there is no ingredients
     heading, it reads the list just above the method.
- Each ingredient line is split into quantity, unit and name by `parseIngredientLine()`.
  It handles Hebrew units (כוס, כף, כפית, גרם, ק״ג…), fractions and ranges.
- Lines like "For the dough:" become named instruction parts.
- Some sites can't be read: those that block automatic requests, need a login, or load
  the recipe with JavaScript after the page opens.

### 5.4 Scan a nutrition label (free, on the phone)

1. The photo is resized on the phone (`expo-image-manipulator`).
2. Tesseract.js runs two passes in "sparse text" mode: Hebrew + English for the row
   names, and English only for the digits (more reliable).
3. Words are grouped into table rows by their position. For Hebrew tables, the
   per-100 g value is the rightmost number.
4. Rows are matched to nutrients by keywords (אנרגיה, חלבונים, פחמימות, סוכרים,
   שומנים, רוויות, נתרן, and English equivalents). Salt is converted to sodium, and kJ to
   kcal.
5. A sanity check fixes a missed decimal point. It uses
   calories ≈ 4×protein + 4×carbs + 9×fat, saturated fat ≤ fat, and sugar ≤ carbs.
6. The values fill the form and the user checks them before saving.

The photo never leaves the phone. Only the OCR engine and language data are downloaded
(once) from the jsDelivr CDN.

### 5.5 Optional Claude backup

If the user saves an Anthropic API key in Settings, Claude is used **only when the free
method fails**:
- in `src/importRecipe.ts`, Claude's server-side web fetch reads the page;
- in `src/scan.ts`, Claude reads the label photo.

Without a key, the app is entirely free.

---

## 6. Usability and design

- **Mobile first.** Built for one-handed use on iPhone: large touch targets, bottom tab
  bar, full-screen home-screen mode, safe-area handling around the notch.
- **Look.** Pastel pink palette (`src/theme.ts`), a flower logo, rounded cards.
- **Fonts.** Lato for English. Hebrew uses Rubik through a font fallback, so mixed
  Hebrew/English lines show each script in its own font.
- **English app, Hebrew recipes.** The interface is in English. Each recipe can be set to
  עברית, which aligns its text right-to-left (`src/direction.ts`). Ingredient suggestions
  appear in the recipe's language.
- **Original vs. cooking.** The recipe page is read-only and always shows the original.
  Editing needs the explicit "Edit recipe" button, and per-cook changes live in cooking
  mode. This avoids changing a recipe by accident.
- **Typing help.**
  - Ingredient names suggest as you type, from the built-in list, the user's products and
    names typed before.
  - Amounts accept "1½", "1/2" and "1,5".
  - Units come from a picker.
- **Measurements.** Show amounts as written, in grams, in cups, or in lb & oz, with a
  second approximate amount under each one.
- **Offline.** The service worker caches the app (network first, cache as fallback), so
  it opens without internet. Import and the first label scan need a connection.
- **Feedback.** Clear messages when an import or scan fails, saying why and what to do.
  Dialogs use the browser's alert/confirm on the web (`src/alert.ts`).

---

## 7. Security and privacy

- No accounts, no server database: user data stays on the phone.
- The API route only fetches public http/https pages and returns HTML. It sends no CORS
  headers, so it can't be used by other websites in a browser.
- The optional API key is stored only on the device, and is excluded from backups and
  from the GitHub repository.
- Label photos are processed on the device.

## 8. Limitations and possible improvements

| Limitation | Possible improvement |
|---|---|
| Data lives in one browser on one phone; deleting the app or clearing Safari data loses it | Regular backups; optionally a cloud sync service |
| OCR can misread digits on blurry or curved labels | Better photo guidance, image sharpening, barcode lookup in Open Food Facts |
| Some sites block automatic reading or load recipes with JavaScript | Paste-text import (parse a copied recipe) |
| Built-in nutrition values are typical, not exact | Scan the actual package label |
| `/api/page` can be called by non-browser clients | Rate limiting or an allow-list if abuse appears |

## 9. Key libraries

| Library | Use |
|---|---|
| `expo`, `react-native`, `react-native-web` | App framework, rendered for the web |
| `expo-router` | Entry point, HTML shell, API route |
| `@react-native-async-storage/async-storage` | On-device storage |
| `expo-image-picker`, `expo-image-manipulator` | Taking/choosing and resizing label photos |
| `tesseract.js` | Open-source OCR for labels |
| `@expo-google-fonts/lato`, `@expo-google-fonts/rubik` | Fonts |
| `@anthropic-ai/sdk` | Optional Claude backup |
