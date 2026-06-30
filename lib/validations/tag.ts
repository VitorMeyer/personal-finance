import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const tagNameSchema = z
  .string()
  .trim()
  .min(1, "Nome é obrigatório")
  .max(TEXT_LIMITS.TAG_NAME_MAX_LENGTH, `Nome deve ter no máximo ${TEXT_LIMITS.TAG_NAME_MAX_LENGTH} caracteres`);
const colorSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.COLOR_MAX_LENGTH, `Cor deve ter no máximo ${TEXT_LIMITS.COLOR_MAX_LENGTH} caracteres`);

export const createTagSchema = z.object({
  name: tagNameSchema,
  color: colorSchema.optional(),
});

export const updateTagSchema = createTagSchema.partial();

export type CreateTagInput = z.infer<typeof createTagSchema>;
export type UpdateTagInput = z.infer<typeof updateTagSchema>;
