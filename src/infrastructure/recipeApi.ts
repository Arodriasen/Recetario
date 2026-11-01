// Cliente de las funciones del servidor (Cloudflare Pages Functions en /api).
import type { RecipeContent } from '../domain/recipe';
import type { RawRecipe } from '../domain/recipeParsing';
import { recipeContentSchema } from '../domain/recipeSchema';
import { getAppToken } from './settings';

export type ExtractResult =
  | { found: true; recipe: RawRecipe }
  | { found: false; title: string; text: string; sourceUrl: string };

export type ConvertInput = { recipe: RawRecipe } | { text: string; title: string; sourceUrl: string };

async function call<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'X-App-Token': getAppToken(), ...init.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (response.status === 401) throw new Error('Clave de acceso incorrecta. Revísala en Ajustes.');
    throw new Error(body?.error ?? `Error del servidor (${response.status})`);
  }
  return (await response.json()) as T;
}

export interface SearchResult {
  title: string;
  url: string;
  imageUrl: string | null;
  site: string;
}

export function searchRecipes(query: string): Promise<SearchResult[]> {
  return call<SearchResult[]>(`/api/search?q=${encodeURIComponent(query)}`, { method: 'GET' });
}

export function extractRecipe(url: string): Promise<ExtractResult> {
  return call<ExtractResult>(`/api/extract?url=${encodeURIComponent(url)}`, { method: 'GET' });
}

export async function convertRecipe(input: ConvertInput): Promise<RecipeContent> {
  const result = await call<unknown>('/api/convert', { method: 'POST', body: JSON.stringify(input) });
  return recipeContentSchema.parse(result);
}
