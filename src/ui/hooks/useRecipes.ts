import { useCallback, useEffect, useState } from 'react';
import type { Recipe } from '../../domain/recipe';
import { recipeRepository } from '../../infrastructure/recipeRepository';

export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const reload = useCallback(() => {
    void recipeRepository.getAll().then(setRecipes);
  }, []);
  useEffect(reload, [reload]);
  return { recipes, reload };
}

/** undefined = cargando, null = no existe. */
export function useRecipe(id: string | undefined) {
  const [recipe, setRecipe] = useState<Recipe | null | undefined>(id ? undefined : null);
  useEffect(() => {
    if (id) void recipeRepository.get(id).then((r) => setRecipe(r ?? null));
  }, [id]);

  const update = useCallback(
    async (changes: Partial<Recipe>) => {
      if (!recipe) return;
      const next = { ...recipe, ...changes, updatedAt: new Date().toISOString() };
      setRecipe(next);
      await recipeRepository.save(next);
    },
    [recipe],
  );

  return { recipe, update };
}
