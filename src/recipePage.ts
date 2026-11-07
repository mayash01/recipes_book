import { hasHebrew } from './direction';
import { ImportedRecipe } from './importRecipe';
import { InstructionSection, newId } from './types';
import { parseIngredientLine } from './units';

// Free recipe import: most recipe sites embed the recipe as schema.org data
// (JSON-LD or microdata) for Google, so it can be read without any AI.

// The browser can't read other sites directly (CORS), so the app's own server
// fetches the page (app/api/page+api.ts)
async function fetchPage(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  let response: Response;
  try {
    response = await fetch(`/api/page?url=${encodeURIComponent(url)}`, { signal: controller.signal });
  } catch {
    throw new Error('The page could not be opened. Check your internet connection.');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    const reason = await response.text().catch(() => '');
    throw new Error(
      `${reason || 'The page could not be opened.'} Some sites block automatic reading — in that case, copy the recipe in by hand.`,
    );
  }
  return response.text();
}

// Removes HTML tags and entities ("&amp;", "<br>")
function clean(text: unknown): string {
  if (typeof text !== 'string') return '';
  const doc = new DOMParser().parseFromString(`<html><body>${text}</body></html>`, 'text/html');
  return (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function cleanLines(text: string): string[] {
  return text
    .split(/<br\s*\/?>|<\/p>|<\/li>|\n/i)
    .map(clean)
    .filter(Boolean);
}

// Matches "Recipe", "schema:Recipe", "http://schema.org/Recipe", or a list containing one
const isType = (node: any, type: string) =>
  [node?.['@type']].flat().some((t) => typeof t === 'string' && new RegExp(`(^|[:/])${type}$`, 'i').test(t));

function findRecipe(node: any): any {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipe(item);
      if (found) return found;
    }
    return null;
  }
  if (isType(node, 'Recipe')) return node;
  return findRecipe(node['@graph']) ?? findRecipe(node.mainEntity);
}

function toSections(instructions: any): InstructionSection[] {
  const sections: InstructionSection[] = [];
  let loose: InstructionSection | null = null;
  const addStep = (text: string) => {
    if (!text) return;
    if (!loose) {
      loose = { id: newId(), title: '', steps: [] };
      sections.push(loose);
    }
    loose.steps.push(text);
  };

  const walk = (item: any) => {
    if (typeof item === 'string') {
      cleanLines(item).forEach(addStep);
    } else if (Array.isArray(item)) {
      item.forEach(walk);
    } else if (isType(item, 'HowToSection')) {
      const section: InstructionSection = { id: newId(), title: clean(item.name), steps: [] };
      const steps = item.itemListElement ?? [];
      (Array.isArray(steps) ? steps : [steps]).forEach((s: any) => {
        const text = typeof s === 'string' ? clean(s) : clean(s?.text ?? s?.name);
        if (text) section.steps.push(text);
      });
      sections.push(section);
      loose = null;
    } else if (item && typeof item === 'object') {
      addStep(clean(item.text ?? item.name));
    }
  };
  walk(instructions);
  return sections.map(splitLongStep).filter((s) => s.steps.length > 0);
}

// Some sites put the whole method in one paragraph: split it into one step per sentence
function splitLongStep(section: InstructionSection): InstructionSection {
  if (section.steps.length !== 1 || section.steps[0].length < 250) return section;
  const text = section.steps[0].replace(METHOD_HEADING_START, '');
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [text];
  return { ...section, steps: sentences.map((t) => t.trim()).filter((t) => t.length > 1) };
}

function firstNumber(value: unknown): number | null {
  const text = Array.isArray(value) ? value.join(' ') : String(value ?? '');
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

function pickCategory(value: unknown, categories: string[]): string {
  // Sites often give several, e.g. "Breakfast, Brunch, Main course"
  const options = (Array.isArray(value) ? value : [value])
    .flatMap((v) => clean(v).split(','))
    .map((v) => v.trim())
    .filter(Boolean);
  for (const option of options) {
    const known = categories.find((c) => c.toLowerCase() === option.toLowerCase());
    if (known) return known;
  }
  return options[0] ?? '';
}

function fromJsonLd(doc: Document) {
  for (const script of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))) {
    let data;
    try {
      data = JSON.parse(script.textContent ?? '');
    } catch {
      continue; // Some sites have broken JSON — try the next block
    }
    const recipe = findRecipe(data);
    if (recipe) {
      return {
        title: clean(recipe.name),
        yield: recipe.recipeYield,
        category: recipe.recipeCategory,
        ingredients: (recipe.recipeIngredient ?? recipe.ingredients ?? []).map(clean),
        sections: toSections(recipe.recipeInstructions),
      };
    }
  }
  return null;
}

function fromMicrodata(doc: Document) {
  const root = doc.querySelector('[itemtype*="schema.org/Recipe"]');
  if (!root) return null;
  const texts = (selector: string) =>
    Array.from(root.querySelectorAll(selector)).map((el) => clean(el.textContent));
  const instructionEls = Array.from(root.querySelectorAll('[itemprop="recipeInstructions"]'));
  const steps = instructionEls.flatMap((el) => {
    const items = Array.from(el.querySelectorAll('li'));
    return items.length ? items.map((li) => clean(li.textContent)) : cleanLines(el.innerHTML);
  });
  return {
    title: texts('[itemprop="name"]')[0] ?? '',
    yield: texts('[itemprop="recipeYield"]')[0],
    category: texts('[itemprop="recipeCategory"]')[0],
    ingredients: texts('[itemprop="recipeIngredient"], [itemprop="ingredients"]'),
    sections: toSections(steps),
  };
}

// Last resort for sites without recipe data: find the "Ingredients" and "Method"
// headings and read the lists that follow them
const INGREDIENTS_HEADING = /^(ה?מצרכים|ה?רכיבים|ה?חומרים|מה צריך|ingredients)\s*:?$/i;
const METHOD_WORDS =
  'אופן ה?הכנה|הוראות ה?הכנה|דרך ה?הכנה|שלבי ה?הכנה|ה?הכנה|instructions|method|directions|preparation';
const METHOD_HEADING = new RegExp(`^(${METHOD_WORDS})\\s*:?$`, 'i');
const METHOD_HEADING_START = new RegExp(`^(${METHOD_WORDS})\\s*:?\\s+`, 'i');

function findHeading(doc: Document, pattern: RegExp): Element | null {
  const candidates = doc.querySelectorAll('h1, h2, h3, h4, h5, h6, strong, b, p, span, div, dt, th');
  for (const el of Array.from(candidates)) {
    const text = clean(el.textContent);
    if (text.length <= 30 && pattern.test(text)) return el;
  }
  return null;
}

function linesAfter(heading: Element): string[] {
  // A heading wrapped in its own box: continue after the box
  let start: Element | null = heading;
  while (start && !start.nextElementSibling && start.parentElement) start = start.parentElement;

  const lines: string[] = [];
  for (let el = start?.nextElementSibling; el; el = el.nextElementSibling) {
    const text = clean(el.textContent);
    if (INGREDIENTS_HEADING.test(text) || METHOD_HEADING.test(text)) break;
    if (/^H[1-4]$/.test(el.tagName) && lines.length) break;
    const items = Array.from(el.querySelectorAll('li'));
    lines.push(...(items.length ? items.map((li) => clean(li.textContent)) : cleanLines(el.innerHTML)));
    if (lines.length > 80) break;
  }
  return lines.filter(Boolean);
}

// Short lines ending with ":" ("For the dough:") start a new named part
function linesToSections(lines: string[]): InstructionSection[] {
  const sections: InstructionSection[] = [{ id: newId(), title: '', steps: [] }];
  for (const line of lines) {
    if (line.length <= 40 && line.endsWith(':')) {
      sections.push({ id: newId(), title: line.slice(0, -1).trim(), steps: [] });
    } else {
      sections[sections.length - 1].steps.push(line.replace(/^\d+[.)]\s*/, ''));
    }
  }
  return sections.filter((s) => s.steps.length > 0);
}

// Lines in the blocks just above an element, up to the previous heading
function linesBefore(heading: Element): string[] {
  let start: Element | null = heading;
  while (start && !start.previousElementSibling && start.parentElement) start = start.parentElement;

  const blocks: string[][] = [];
  for (let el = start?.previousElementSibling; el; el = el.previousElementSibling) {
    if (/^H[1-6]$/.test(el.tagName)) break;
    const items = Array.from(el.querySelectorAll('li'));
    blocks.unshift(items.length ? items.map((li) => clean(li.textContent)) : cleanLines(el.innerHTML));
    if (blocks.flat().length > 60) break;
  }
  return blocks.flat().filter(Boolean);
}

// "10-12 עוגיות גדולות", "6 מנות", "Serves 4"
const YIELD_LINE =
  /^(\d[\d\s-]*(מנות|סועדים|עוגיות|יחידות|פרוסות|כדורים|servings?|portions?|cookies|pieces)|(כמות|מספיק ל|serves|makes|yield))/i;

const isPartTitle = (line: string) => line.length <= 40 && line.endsWith(':');

function fromHeadings(doc: Document) {
  const ingredientsHeading = findHeading(doc, INGREDIENTS_HEADING);
  const methodHeading = findHeading(doc, METHOD_HEADING);
  if (!ingredientsHeading && !methodHeading) return null;

  // Some sites have no "Ingredients" heading: the list sits right above the method
  let lines = ingredientsHeading ? linesAfter(ingredientsHeading) : linesBefore(methodHeading!);
  const yieldLine = lines.find((l) => YIELD_LINE.test(l));
  lines = lines.filter((l) => l !== yieldLine && !isPartTitle(l));
  // Without a heading, only trust it if it looks like a list of amounts
  if (!ingredientsHeading && !lines.some((l) => /^\d|^[½¼¾⅓]|^חצי|^רבע/.test(l))) return null;

  return {
    title: clean(doc.querySelector('h1')?.textContent),
    yield: yieldLine,
    category: undefined,
    ingredients: lines,
    sections: methodHeading ? linesToSections(linesAfter(methodHeading)) : [],
  };
}

export async function importRecipeFree(url: string, categories: string[]): Promise<ImportedRecipe> {
  if (typeof DOMParser === 'undefined') {
    throw new Error('Free import works in the web app only.');
  }
  const html = await fetchPage(url);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const found = fromJsonLd(doc) ?? fromMicrodata(doc) ?? fromHeadings(doc);
  if (!found || found.ingredients.filter(Boolean).length === 0) {
    throw new Error(
      "The recipe couldn't be found on this page. If the site needs a login or loads the recipe later with JavaScript, copy it in by hand.",
    );
  }

  const title =
    found.title ||
    clean(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')) ||
    clean(doc.title);
  const ingredients = found.ingredients.filter(Boolean).map((line: string) => ({
    id: newId(),
    ...parseIngredientLine(line),
    productId: null,
  }));
  const servings = firstNumber(found.yield);

  return {
    title,
    language: hasHebrew(title + found.ingredients.join(' ')) ? 'he' : 'en',
    category: pickCategory(found.category, categories),
    servings: servings && servings > 0 && servings < 100 ? servings : 4,
    ingredients,
    sections: found.sections,
    notes: '',
  };
}
