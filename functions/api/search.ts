// GET /api/search?q=… → busca recetas en webs de Thermomix.
import { checkToken, error, json, type Env } from '../../server/http';
import { SearchError, searchRecipes } from '../../server/recipeSearch';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const denied = checkToken(request, env);
  if (denied) return denied;

  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (query.length < 2) return error('Escribe qué receta quieres buscar.', 400);

  try {
    return json(await searchRecipes(query.slice(0, 100)));
  } catch (e) {
    if (e instanceof SearchError) return error(e.message, 502);
    throw e;
  }
};
