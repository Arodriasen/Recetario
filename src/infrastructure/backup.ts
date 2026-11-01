// Copias de seguridad en un .json que se guarda en la app Archivos del iPhone
// (menú Compartir → "Guardar en Archivos"), y que se puede mandar por AirDrop o WhatsApp.
import type { Recipe } from '../domain/recipe';
import { backupSchema, type Backup } from '../domain/recipeSchema';

export async function exportRecipes(recipes: Recipe[], fileName: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const backup: Backup = { app: 'recetario', version: 1, exportedAt: new Date().toISOString(), recipes };
  const file = new File([JSON.stringify(backup, null, 2)], fileName, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export async function readBackup(file: File): Promise<Recipe[]> {
  const json: unknown = JSON.parse(await file.text());
  return backupSchema.parse(json).recipes;
}

export function backupFileName(prefix: string): string {
  const date = new Date().toISOString().slice(0, 10);
  const safe = prefix.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  return `${safe}-${date}.json`;
}
