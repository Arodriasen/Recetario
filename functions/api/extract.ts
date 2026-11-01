// GET /api/extract?url=… → descarga la página y saca la receta.
import { checkToken, error, json, type Env } from '../../server/http';
import { extractRecipe, pageText, pageTitle } from '../../server/recipeExtractor';

// La IA gratuita tiene una ventana de contexto pequeña (~24.000 tokens).
const MAX_TEXT_CHARS = 40_000;

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const denied = checkToken(request, env);
  if (denied) return denied;

  const target = new URL(request.url).searchParams.get('url');
  let url: URL;
  try {
    url = new URL(target ?? '');
  } catch {
    return error('La dirección no es válida.', 400);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return error('Solo se admiten enlaces web.', 400);

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        // Algunas webs bloquean peticiones que no parecen de un navegador.
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        'Accept-Language': 'es-ES,es;q=0.9',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });
  } catch {
    return error('No se pudo conectar con esa web.', 502);
  }
  if (!response.ok) return error(`La web respondió con un error (${response.status}).`, 502);

  const html = await response.text();
  const finalUrl = response.url || url.toString();
  const recipe = extractRecipe(html, finalUrl);
  if (recipe) return json({ found: true, recipe });

  const text = pageText(html);
  if (text.length > MAX_TEXT_CHARS) {
    return error('Esta web no publica la receta en formato estándar y la página es demasiado larga para la IA gratuita. Puedes copiar la receta a mano con el botón ✏️.', 422);
  }
  return json({ found: false, title: pageTitle(html), text, sourceUrl: finalUrl });
};
