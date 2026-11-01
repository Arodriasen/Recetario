// Saca la receta de una página web. Casi todos los blogs de recetas publican un bloque
// JSON-LD de schema.org/Recipe para Google; si no lo hay, devolvemos el texto de la
// página para que lo interprete la IA.
import type { RawRecipe } from '../src/domain/recipeParsing';

type Json = Record<string, unknown>;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

function clean(value: unknown): string {
  if (typeof value !== 'string') return '';
  return decodeEntities(value.replace(/<[^>]*>/g, ' '))
    .replace(/\*\*|__/g, '')
    .replace(/^(\d+(?:[.,]\d+)?)\s*count\b/i, '$1') // "2count Dientes de ajo"
    .replace(/\s+/g, ' ')
    .trim();
}

function isRecipe(node: Json): boolean {
  const type = node['@type'];
  return type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'));
}

function findRecipe(node: unknown): Json | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findRecipe(item);
      if (found) return found;
    }
    return null;
  }
  if (node && typeof node === 'object') {
    const obj = node as Json;
    if (isRecipe(obj)) return obj;
    if (obj['@graph']) return findRecipe(obj['@graph']);
    if (obj.mainEntity) return findRecipe(obj.mainEntity);
  }
  return null;
}

function imageOf(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return imageOf(value[0]);
  if (value && typeof value === 'object') return imageOf((value as Json).url);
  return null;
}

function servingsOf(value: unknown): number | null {
  const first = Array.isArray(value) ? value[0] : value;
  if (typeof first === 'number') return first;
  const match = typeof first === 'string' ? /\d+/.exec(first) : null;
  return match ? Number(match[0]) : null;
}

/** Duraciones ISO 8601 como "PT1H30M". */
function minutesOf(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(value);
  if (!match) return null;
  const minutes = Number(match[1] ?? 0) * 1440 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  return minutes > 0 ? minutes : null;
}

function instructionsOf(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(/\n+|(?<=\.)\s+(?=\d+[.)-])/).map(clean).filter(Boolean);
  }
  if (Array.isArray(value)) return value.flatMap(instructionsOf);
  if (value && typeof value === 'object') {
    const obj = value as Json;
    if (obj.itemListElement) {
      const steps = instructionsOf(obj.itemListElement);
      const name = clean(obj.name);
      return obj['@type'] === 'HowToSection' && name ? [`— ${name} —`, ...steps] : steps;
    }
    const text = clean(obj.text) || clean(obj.name);
    return text ? [text] : [];
  }
  return [];
}

function jsonLdBlocks(html: string): unknown[] {
  const blocks: unknown[] = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(regex)) {
    try {
      blocks.push(JSON.parse(match[1].trim()));
    } catch {
      // Hay webs con JSON-LD mal formado; seguimos con el siguiente bloque.
    }
  }
  return blocks;
}

export function extractRecipe(html: string, sourceUrl: string): RawRecipe | null {
  const node = findRecipe(jsonLdBlocks(html));
  if (!node) return null;
  const ingredients = (Array.isArray(node.recipeIngredient) ? node.recipeIngredient : []).map(clean).filter(Boolean);
  const steps = instructionsOf(node.recipeInstructions);
  if (ingredients.length === 0 && steps.length === 0) return null;

  const image = imageOf(node.image);
  return {
    title: clean(node.name) || 'Receta sin título',
    description: clean(node.description) || null,
    imageUrl: image ? new URL(image, sourceUrl).toString() : null,
    sourceUrl,
    servings: servingsOf(node.recipeYield),
    totalMinutes: minutesOf(node.totalTime) ?? minutesOf(node.cookTime),
    ingredients,
    steps,
  };
}

export function pageTitle(html: string): string {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? clean(match[1]) : '';
}

/** Texto visible de la página, sin scripts, estilos ni menús. */
export function pageText(html: string): string {
  const body = html
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|p|li|h[1-6]|div|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ');
  return decodeEntities(body)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}
