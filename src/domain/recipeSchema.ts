// Validación de recetas que llegan de fuera (IA o copias de seguridad).
import { z } from 'zod';

export const tm6SettingsSchema = z.object({
  timeSeconds: z.number().int().nonnegative().nullable(),
  temperature: z.union([z.number(), z.literal('varoma')]).nullable(),
  speed: z.string().nullable(),
  reverse: z.boolean(),
  mode: z.string().nullable(),
});

export const ingredientSchema = z.object({
  quantity: z.number().nullable(),
  unit: z.string().nullable(),
  name: z.string(),
  note: z.string().nullable(),
});

export const stepSchema = z.object({
  text: z.string(),
  tm6: tm6SettingsSchema.nullable(),
});

export const recipeContentSchema = z.object({
  title: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  servings: z.number().nullable(),
  totalMinutes: z.number().nullable(),
  ingredients: z.array(ingredientSchema),
  steps: z.array(stepSchema),
  tags: z.array(z.string()),
});

export const recipeSchema = recipeContentSchema.extend({
  id: z.string(),
  favorite: z.boolean(),
  adaptedWithAi: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const backupSchema = z.object({
  app: z.literal('recetario'),
  version: z.literal(1),
  exportedAt: z.string(),
  recipes: z.array(recipeSchema),
});

export type Backup = z.infer<typeof backupSchema>;
