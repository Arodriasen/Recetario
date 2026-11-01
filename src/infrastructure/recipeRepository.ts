// Las recetas viven en IndexedDB, dentro del propio iPhone (funciona sin conexión).
import { openDB, type DBSchema } from 'idb';
import type { Recipe } from '../domain/recipe';

interface RecetarioDb extends DBSchema {
  recipes: { key: string; value: Recipe; indexes: { byUpdatedAt: string } };
}

const dbPromise = openDB<RecetarioDb>('recetario', 1, {
  upgrade(db) {
    const store = db.createObjectStore('recipes', { keyPath: 'id' });
    store.createIndex('byUpdatedAt', 'updatedAt');
  },
});

export const recipeRepository = {
  async getAll(): Promise<Recipe[]> {
    const recipes = await (await dbPromise).getAllFromIndex('recipes', 'byUpdatedAt');
    return recipes.reverse();
  },

  async get(id: string): Promise<Recipe | undefined> {
    return (await dbPromise).get('recipes', id);
  },

  async save(recipe: Recipe): Promise<void> {
    await (await dbPromise).put('recipes', recipe);
  },

  async saveMany(recipes: Recipe[]): Promise<void> {
    const tx = (await dbPromise).transaction('recipes', 'readwrite');
    await Promise.all([...recipes.map((r) => tx.store.put(r)), tx.done]);
  },

  async remove(id: string): Promise<void> {
    await (await dbPromise).delete('recipes', id);
  },
};
