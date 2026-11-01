// Adapta una receta a pasos de Thermomix TM6 con Workers AI (gratis: 10.000 neuronas al día,
// unas 15 recetas con Llama 3.3 70B), con salida JSON forzada por esquema.
import { hasTm6Settings, type RecipeContent, type Step } from '../src/domain/recipe';
import type { RawRecipe } from '../src/domain/recipeParsing';
import { recipeContentSchema } from '../src/domain/recipeSchema';

const DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

const nullable = (type: string) => ({ type: [type, 'null'] });

const RECIPE_JSON_SCHEMA = {
  type: 'object',
  required: ['title', 'description', 'imageUrl', 'sourceUrl', 'servings', 'totalMinutes', 'ingredients', 'steps', 'tags'],
  properties: {
    title: { type: 'string' },
    description: nullable('string'),
    imageUrl: nullable('string'),
    sourceUrl: nullable('string'),
    servings: nullable('number'),
    totalMinutes: nullable('number'),
    tags: { type: 'array', items: { type: 'string' } },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        required: ['quantity', 'unit', 'name', 'note'],
        properties: {
          quantity: nullable('number'),
          unit: nullable('string'),
          name: { type: 'string' },
          note: nullable('string'),
        },
      },
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        required: ['text', 'tm6'],
        properties: {
          text: { type: 'string' },
          tm6: {
            type: ['object', 'null'],
            required: ['timeSeconds', 'temperature', 'speed', 'reverse', 'mode'],
            properties: {
              timeSeconds: nullable('integer'),
              temperature: { type: ['number', 'string', 'null'] },
              speed: nullable('string'),
              reverse: { type: 'boolean' },
              mode: nullable('string'),
            },
          },
        },
      },
    },
  },
};

const SYSTEM_PROMPT = `Eres un experto en cocina con Thermomix TM6. Recibes una receta (ya estructurada o como texto de una página web) y la devuelves adaptada para seguirla paso a paso en la TM6, al estilo de la cocina guiada de Cookidoo. Respondes solo con el JSON pedido.

Reglas:
- Todo en español de España. Si la receta está en otro idioma, tradúcela; convierte medidas imperiales (cups, oz, °F) a métricas.
- Si la receta ya es de Thermomix, respeta sus tiempos, temperaturas y velocidades. Si es una receta tradicional, adáptala a la TM6 cuando tenga sentido (picar, sofreír, triturar, amasar, cocer, varoma…); lo que no se haga en la máquina (hornear, freír en sartén, montar el plato) se queda como paso con tm6 = null.
- Un paso es lo que se hace de una vez en la máquina: los ingredientes que se ponen en el vaso y la programación que va justo después, juntos. No separes "añade X" y "programa" en dos pasos.
- Lo que se hace con la máquina en marcha (añadir por el bocal, verter el aceite en hilo para emulsionar, "mientras", "durante") va en el texto del paso de esa programación, nunca en un paso aparte.
- Cada paso tiene como mucho UNA programación. Si el original encadena varias (trocear y luego sofreír), divídelo en varios pasos.
- tm6 = null solo en los pasos que no usan la máquina: reposar, hornear, sartén, colar, emplatar, decorar…
- tm6.timeSeconds: segundos (número entero). tm6.temperature: número en °C (37 a 120) o el texto "varoma", o null. tm6.speed: texto "cuchara", "0.5" a "10", "turbo", o un rango "5-10" para velocidad progresiva. tm6.reverse: true si es giro inverso (a la izquierda). tm6.mode: solo para modos especiales ("Amasar", "Turbo", "Cocción lenta", "Sous-vide", "Fermentar", "Espesar", "Calentar"); si no, null.
- El texto de cada paso es breve, en imperativo, e incluye cantidades cuando se añade algo ("Añade 200 g de cebolla al vaso."). No escribas la programación en el texto ("Programa 2 minutos a velocidad 5", "a 100 °C"): va solo en tm6 y la app la muestra aparte.
- Ingredientes: separa cantidad numérica, unidad y nombre ("200 g de harina" → quantity 200, unit "g", name "harina"). Sin cantidad (sal al gusto): quantity y unit null, y "al gusto" en note.
- No inventes datos: si no sabes las raciones o el tiempo total, ponlos a null. Copia imageUrl y sourceUrl tal cual te lleguen.
- Si el texto no contiene ninguna receta, devuelve title "Sin receta" con ingredients y steps vacíos.
- tags: de 1 a 4 etiquetas cortas en minúscula ("postre", "sin gluten", "cena rápida").

Ejemplo de cómo dividir los pasos. Original: "Ponemos en el vaso el tomate, el pan y el ajo y trituramos 1 minuto a velocidad 5. Después programamos 2 minutos a velocidad 10 y vamos echando el aceite por el bocal. Dejamos enfriar en la nevera." Resultado:
1. "Pon en el vaso 1 kg de tomate, 200 g de pan y 1 diente de ajo." → tm6 1 min, vel. 5
2. "Vierte 150 g de aceite por el bocal poco a poco mientras tritura." → tm6 2 min, vel. 10
3. "Deja enfriar en la nevera." → tm6 null`;

export type ConvertInput = { recipe: RawRecipe } | { text: string; title: string; sourceUrl: string };

function userMessage(input: ConvertInput): string {
  if ('recipe' in input) {
    return `Adapta esta receta a la TM6:\n\n${JSON.stringify(input.recipe, null, 2)}`;
  }
  return `Esta es la página web ${input.sourceUrl} (título: "${input.title}"). Extrae la receta y adáptala a la TM6. imageUrl = null, sourceUrl = "${input.sourceUrl}".\n\n${input.text}`;
}

/** Los modelos pequeños a veces devuelven "100" o "100°C" como texto; lo arreglamos antes de validar. */
function normalize(data: unknown): unknown {
  if (!data || typeof data !== 'object') return data;
  const recipe = data as { tags?: unknown; steps?: { tm6?: Record<string, unknown> | null }[] };
  if (Array.isArray(recipe.tags)) recipe.tags = recipe.tags.map((t) => String(t).toLowerCase());
  for (const step of recipe.steps ?? []) {
    const tm6 = step.tm6;
    if (!tm6) continue;
    if (typeof tm6.temperature === 'string') {
      const t = tm6.temperature.toLowerCase();
      tm6.temperature = t.includes('varoma') ? 'varoma' : /\d+/.test(t) ? Number(/\d+/.exec(t)![0]) : null;
    }
    if (typeof tm6.speed === 'number') tm6.speed = String(tm6.speed);
    if (typeof tm6.timeSeconds === 'number') tm6.timeSeconds = Math.round(tm6.timeSeconds);
    tm6.reverse = tm6.reverse === true;
    const empty = tm6.timeSeconds == null && tm6.temperature == null && tm6.speed == null && !tm6.reverse && tm6.mode == null;
    if (empty) step.tm6 = null;
  }
  return data;
}

const WHILE_RUNNING = /\b(bocal|en marcha|en hilo|sin parar|sin detener)\b/i;
const ADDS_TO_BOWL = /^(añade|añadir|pon|incorpora|agrega|echa)\b/i;
const OUTSIDE_BOWL = /\b(sartén|horno|bandeja|molde|plato|cuenco|fuente|cazo|olla)\b/i;

/**
 * Red de seguridad por si la IA parte en dos lo que en Cookidoo es un solo paso:
 * - lo que se hace con la máquina en marcha ("vierte el aceite por el bocal") se une al paso que programa;
 * - "añade X al vaso" sin programación se une a la programación que va justo después.
 */
function mergeSteps(steps: Step[]): Step[] {
  const merged = steps.map((step) => ({ ...step }));
  for (let i = 0; i < merged.length; i++) {
    const step = merged[i];
    if (hasTm6Settings(step.tm6)) continue;
    const previous = merged[i - 1];
    const next = merged[i + 1];
    const nextProgrammed = next && hasTm6Settings(next.tm6);
    if (WHILE_RUNNING.test(step.text) && previous && hasTm6Settings(previous.tm6)) {
      previous.text = `${previous.text} ${step.text}`;
    } else if (nextProgrammed && (WHILE_RUNNING.test(step.text) || (ADDS_TO_BOWL.test(step.text) && !OUTSIDE_BOWL.test(step.text)))) {
      next.text = `${step.text} ${next.text}`;
    } else {
      continue;
    }
    merged.splice(i, 1);
    i--;
  }
  return merged;
}

export class ConversionError extends Error {}

export async function convertToTm6(input: ConvertInput, ai: Ai, model = DEFAULT_MODEL): Promise<RecipeContent> {
  let result: { response?: unknown };
  try {
    result = (await ai.run(model as keyof AiModels, {
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage(input) },
      ],
      response_format: { type: 'json_schema', json_schema: RECIPE_JSON_SCHEMA },
      max_tokens: 4096,
      temperature: 0.2,
    } as never)) as { response?: unknown };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (/neuron|limit|quota|429/i.test(message)) {
      throw new ConversionError('Se ha gastado la IA gratuita de hoy. Vuelve a intentarlo mañana.');
    }
    if (/JSON Mode/i.test(message)) throw new ConversionError('La IA no ha sabido adaptar esta receta. Prueba otra vez.');
    throw e;
  }

  // Según el modelo, la respuesta llega ya como objeto o como texto JSON.
  let data = result.response;
  try {
    if (typeof data === 'string') data = JSON.parse(data);
    const recipe = recipeContentSchema.parse(normalize(data));
    return { ...recipe, steps: mergeSteps(recipe.steps) };
  } catch {
    throw new ConversionError('La IA devolvió una receta con un formato inesperado. Prueba otra vez.');
  }
}
