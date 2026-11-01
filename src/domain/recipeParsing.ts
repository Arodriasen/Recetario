// Interpreta texto libre de recetas: cantidades de ingredientes y programaciones
// tipo "5 min/100°/vel 1" que usan casi todos los blogs de Thermomix.
import type { Ingredient, RecipeContent, Step, Tm6Settings } from './recipe';

/** Receta tal y como sale de una web, antes de interpretarla. */
export interface RawRecipe {
  title: string;
  description: string | null;
  imageUrl: string | null;
  sourceUrl: string;
  servings: number | null;
  totalMinutes: number | null;
  ingredients: string[];
  steps: string[];
}

const UNITS = [
  'kg', 'g', 'gr', 'mg', 'l', 'ml', 'cl', 'dl',
  'cucharadas', 'cucharada', 'cucharaditas', 'cucharadita', 'cdas', 'cda', 'cdtas', 'cdta', 'cs', 'cc',
  'tazas', 'taza', 'vasos', 'vaso', 'pizcas', 'pizca', 'dientes', 'diente', 'sobres', 'sobre',
  'latas', 'lata', 'ramitas', 'ramita', 'hojas', 'hoja', 'rodajas', 'rodaja', 'chorrito', 'chorro',
];

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

function parseNumber(text: string): number | null {
  const t = text.trim();
  if (t in FRACTIONS) return FRACTIONS[t];
  const fraction = /^(\d+)\/(\d+)$/.exec(t);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function parseIngredient(line: string): Ingredient {
  const text = line.replace(/\s+/g, ' ').trim();
  const match = /^(\d+(?:[.,]\d+)?|\d+\/\d+|[½¼¾⅓⅔])\s*(.*)$/.exec(text);
  if (!match) return { quantity: null, unit: null, name: text, note: null };

  const quantity = parseNumber(match[1]);
  let rest = match[2];
  let unit: string | null = null;
  const unitMatch = new RegExp(`^(${UNITS.join('|')})\\.?(?=\\s|$)`, 'i').exec(rest);
  if (unitMatch) {
    unit = unitMatch[1].toLowerCase();
    rest = rest.slice(unitMatch[0].length).trim();
  }
  rest = rest.replace(/^de\s+/i, '');
  return { quantity, unit, name: rest || text, note: null };
}

/** Busca la programación de la TM6 dentro del texto de un paso. */
export function parseTm6(text: string): Tm6Settings | null {
  const t = text.toLowerCase();
  let timeSeconds: number | null = null;
  let temperature: number | 'varoma' | null = null;
  let speed: string | null = null;

  const time = /(\d+(?:[.,]\d+)?)\s*(h|horas?|min(?:utos?)?|seg(?:undos?)?|s)\b/.exec(t);
  if (time) {
    const value = Number(time[1].replace(',', '.'));
    const unit = time[2];
    timeSeconds = Math.round(unit.startsWith('h') ? value * 3600 : unit.startsWith('m') ? value * 60 : value);
  }

  const temp = /(\d{2,3})\s*(?:º|°)/.exec(t);
  if (temp) temperature = Number(temp[1]);
  else if (/\/\s*varoma|varoma\s*\/|temp(?:eratura)?\.?\s*varoma/.test(t)) temperature = 'varoma';

  const vel = /vel(?:ocidad)?\.?\s*(cuchara|turbo|\d+(?:[.,]\d)?(?:\s*-\s*\d+(?:[.,]\d)?)?)/.exec(t);
  if (vel) speed = vel[1].replace(',', '.').replace(/\s+/g, '');
  else if (/\bturbo\b/.test(t)) speed = 'turbo';

  const reverse = /giro\s+(a\s+la\s+)?izquierda|giro\s+inverso|⟲/.test(t);

  if (timeSeconds === null && temperature === null && speed === null && !reverse) return null;
  return { timeSeconds, temperature, speed, reverse, mode: null };
}

export function parseStep(text: string): Step {
  return { text: text.trim(), tm6: parseTm6(text) };
}

/** Interpretación sin IA: rápida y gratis, pero menos fina que la adaptación con Claude. */
export function rawToContent(raw: RawRecipe): RecipeContent {
  return {
    title: raw.title,
    description: raw.description,
    imageUrl: raw.imageUrl,
    sourceUrl: raw.sourceUrl,
    servings: raw.servings,
    totalMinutes: raw.totalMinutes,
    ingredients: raw.ingredients.map(parseIngredient),
    steps: raw.steps.map(parseStep),
    tags: [],
  };
}
