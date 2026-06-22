import { z } from "zod";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").positive("Valor deve ser positivo");

export const importSourceSchema = z.enum(["nubank-csv", "inter-csv", "generic-csv"]);

export const columnMappingSchema = z.object({
  date: z.string().min(1),
  description: z.string().min(1),
  amount: z.string().min(1),
  type: z.string().optional(),
  category: z.string().optional(),
});

export const parseRequestSchema = z.object({
  source: importSourceSchema,
  content: z.string().min(1, "Conteúdo do arquivo é obrigatório"),
  columnMapping: columnMappingSchema.optional(),
  context: z.enum(["personal", "business"]),
  defaultAccountId: z.string().optional(),
});

export const enrichRowSchema = z.object({
  date: z.string(),
  description: z.string(),
  amount: moneyInCentsSchema,
  type: z.enum(["income", "expense"]),
  rawCategory: z.string().optional(),
  source: importSourceSchema,
  context: z.enum(["personal", "business"]),
  notes: z.string().optional(),
  installment: z
    .object({
      current: z.number().int().positive(),
      total: z.number().int().positive(),
      groupId: z.string().optional(),
    })
    .optional(),
  categoryId: z.string().optional(),
  categoryName: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  accountId: z.string().optional(),
  isDuplicate: z.boolean().optional(),
  duplicateReason: z.string().optional(),
});

export const confirmRequestSchema = z.object({
  rows: z.array(enrichRowSchema).min(1, "Pelo menos uma linha é obrigatória"),
  source: importSourceSchema,
  fileName: z.string().min(1),
});

export type ParseRequest = z.infer<typeof parseRequestSchema>;
export type ConfirmRequest = z.infer<typeof confirmRequestSchema>;
