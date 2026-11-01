// POST /api/convert → adapta una receta a pasos de TM6 con IA.
import { checkToken, error, json, type Env } from '../../server/http';
import { ConversionError, convertToTm6, type ConvertInput } from '../../server/tm6Converter';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const denied = checkToken(request, env);
  if (denied) return denied;
  let input: ConvertInput;
  try {
    input = (await request.json()) as ConvertInput;
  } catch {
    return error('Petición no válida.', 400);
  }
  if (!('recipe' in input) && !('text' in input)) return error('Falta la receta.', 400);

  try {
    return json(await convertToTm6(input, env.AI, env.AI_MODEL || undefined));
  } catch (e) {
    if (e instanceof ConversionError) return error(e.message, 422);
    console.error('Error de Workers AI:', e);
    return error('Error de la IA. Prueba otra vez en un rato.', 502);
  }
};
