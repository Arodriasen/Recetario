// Modelo de dominio: una receta pensada para seguirse paso a paso con la Thermomix TM6.

/** Programación de la TM6 para un paso. Todo es opcional salvo el giro. */
export interface Tm6Settings {
  timeSeconds: number | null;
  /** Grados (37–120, o hasta 160 en modo alta temperatura) o "varoma". */
  temperature: number | 'varoma' | null;
  /** "cuchara", "0.5"…"10", "turbo" o rangos como "5-10" (velocidad progresiva). */
  speed: string | null;
  reverse: boolean;
  /** Modo especial de la TM6: amasar, turbo, cocción lenta, sous-vide… */
  mode: string | null;
}

export interface Ingredient {
  quantity: number | null;
  unit: string | null;
  name: string;
  note: string | null;
}

export interface Step {
  text: string;
  tm6: Tm6Settings | null;
}

export interface Recipe {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  sourceUrl: string | null;
  servings: number | null;
  totalMinutes: number | null;
  ingredients: Ingredient[];
  steps: Step[];
  tags: string[];
  favorite: boolean;
  adaptedWithAi: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Contenido de una receta sin la parte de persistencia (lo que devuelve la IA o un import). */
export type RecipeContent = Pick<
  Recipe,
  'title' | 'description' | 'imageUrl' | 'sourceUrl' | 'servings' | 'totalMinutes' | 'ingredients' | 'steps' | 'tags'
>;

export function createRecipe(content: RecipeContent, adaptedWithAi: boolean): Recipe {
  const now = new Date().toISOString();
  return {
    ...content,
    id: crypto.randomUUID(),
    favorite: false,
    adaptedWithAi,
    createdAt: now,
    updatedAt: now,
  };
}

export function hasTm6Settings(tm6: Tm6Settings | null): tm6 is Tm6Settings {
  return (
    tm6 !== null &&
    (tm6.timeSeconds !== null || tm6.temperature !== null || tm6.speed !== null || tm6.reverse || tm6.mode !== null)
  );
}

export function scaleIngredient(ingredient: Ingredient, factor: number): Ingredient {
  if (ingredient.quantity === null || factor === 1) return ingredient;
  return { ...ingredient, quantity: ingredient.quantity * factor };
}

export function formatQuantity(quantity: number): string {
  const rounded = quantity >= 10 ? Math.round(quantity) : Math.round(quantity * 100) / 100;
  return rounded.toLocaleString('es-ES');
}

export function formatIngredient(ingredient: Ingredient): string {
  const parts: string[] = [];
  if (ingredient.quantity !== null) parts.push(formatQuantity(ingredient.quantity));
  if (ingredient.unit) parts.push(ingredient.unit);
  parts.push(ingredient.name);
  const text = parts.join(' ');
  return ingredient.note ? `${text} (${ingredient.note})` : text;
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return m > 0 ? `${h} h ${m} min` : `${h} h`;
  if (m > 0) return s > 0 ? `${m} min ${s} s` : `${m} min`;
  return `${s} s`;
}

export function formatTemperature(temperature: number | 'varoma'): string {
  return temperature === 'varoma' ? 'Varoma' : `${temperature} °C`;
}

export function formatSpeed(speed: string): string {
  if (speed === 'cuchara' || speed === 'turbo') return speed === 'cuchara' ? 'vel. cuchara' : 'Turbo';
  return `vel. ${speed.replace('.', ',')}`;
}

/** Resumen al estilo Cookidoo: "5 min · 100 °C · vel. 1 · giro inverso". */
export function formatTm6(tm6: Tm6Settings): string {
  const parts: string[] = [];
  if (tm6.mode) parts.push(tm6.mode);
  if (tm6.timeSeconds !== null) parts.push(formatTime(tm6.timeSeconds));
  if (tm6.temperature !== null) parts.push(formatTemperature(tm6.temperature));
  if (tm6.speed !== null) parts.push(formatSpeed(tm6.speed));
  if (tm6.reverse) parts.push('giro inverso');
  return parts.join(' · ');
}
