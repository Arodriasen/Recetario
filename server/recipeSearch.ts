// Busca recetas en blogs de Thermomix que tienen WordPress: su API pública
// (/wp-json/wp/v2/posts?search=…) es gratis, sin clave, y devuelve JSON.
import { decodeEntities } from './recipeExtractor';

export interface SearchResult {
  title: string;
  url: string;
  imageUrl: string | null;
  site: string;
}

interface Source {
  site: string;
  api: string;
}

const SOURCES: Source[] = [
  { site: 'Thermorecetas', api: 'https://www.thermorecetas.com/wp-json/wp/v2/posts/' },
  { site: 'Velocidad Cuchara', api: 'https://www.velocidadcuchara.com/wp-json/wp/v2/posts' },
];

const PER_SOURCE = 12;

interface WpPost {
  link?: string;
  title?: { rendered?: string };
  yoast_head_json?: { og_image?: { url?: string }[] };
}

async function searchSource(source: Source, query: string): Promise<SearchResult[]> {
  const url = new URL(source.api);
  url.searchParams.set('search', query);
  url.searchParams.set('per_page', String(PER_SOURCE));
  url.searchParams.set('_fields', 'link,title,yoast_head_json.og_image');
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Recetario)', Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`${source.site}: ${response.status}`);
  const posts = (await response.json()) as WpPost[];
  return posts
    .filter((post) => post.link && post.title?.rendered)
    .map((post) => ({
      title: decodeEntities(post.title!.rendered!.replace(/<[^>]*>/g, '')).trim(),
      url: post.link!,
      imageUrl: post.yoast_head_json?.og_image?.[0]?.url ?? null,
      site: source.site,
    }));
}

/** Intercala los resultados de cada web para que no salga una entera antes que la otra. */
function interleave(lists: SearchResult[][]): SearchResult[] {
  const result: SearchResult[] = [];
  const longest = Math.max(0, ...lists.map((list) => list.length));
  for (let i = 0; i < longest; i++) {
    for (const list of lists) if (list[i]) result.push(list[i]);
  }
  return result;
}

export class SearchError extends Error {}

export async function searchRecipes(query: string): Promise<SearchResult[]> {
  const settled = await Promise.allSettled(SOURCES.map((source) => searchSource(source, query)));
  const lists = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  if (lists.length === 0) throw new SearchError('No se ha podido buscar ahora mismo. Prueba otra vez en un rato.');
  return interleave(lists);
}
