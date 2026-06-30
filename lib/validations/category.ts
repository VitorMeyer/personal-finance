import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Nome é obrigatório")
  .max(TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH, `Nome deve ter no máximo ${TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH} caracteres`);
const textualIdSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);
const colorSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.COLOR_MAX_LENGTH, `Cor deve ter no máximo ${TEXT_LIMITS.COLOR_MAX_LENGTH} caracteres`);
const iconSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.ICON_MAX_LENGTH, `Ícone deve ter no máximo ${TEXT_LIMITS.ICON_MAX_LENGTH} caracteres`);

export const createCategorySchema = z.object({
  name: categoryNameSchema,
  kind: z.enum(["income", "expense", "transfer"]),
  context: z.enum(["personal", "business"]).optional(),
  parentId: textualIdSchema.optional(),
  color: colorSchema.optional(),
  icon: iconSchema.optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
