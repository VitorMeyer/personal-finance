import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";
import { recurrenceSchema } from "./transaction.ts";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").positive("Valor deve ser positivo");
const dateStringSchema = z.coerce.date({ error: "Data inválida" }).transform((date) => date.toISOString());
const textualIdSchema = z
  .string()
  .trim()
  .min(1, "ID é obrigatório")
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);
const obligationTitleSchema = z
  .string()
  .trim()
  .min(1, "Título é obrigatório")
  .max(TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH, `Título deve ter no máximo ${TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH} caracteres`);
const obligationDescriptionSchema = z
  .string()
  .trim()
  .max(
    TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH,
    `Descrição deve ter no máximo ${TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres`,
  );
const recurrenceJsonSchema = z
  .string()
  .trim()
  .max(
    TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH,
    `Recorrência deve ter no máximo ${TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres`,
  );

export const obligationTypeSchema = z.enum(["payable", "receivable"]);
export const obligationStatusSchema = z.enum(["pending", "paid", "canceled"]);
export const obligationSourceSchema = z.enum(["manual", "transaction", "credit_card_bill", "recurring"]);
export const obligationContextSchema = z.enum(["personal", "business"]);

export const createObligationSchema = z.object({
  transactionId: textualIdSchema.optional(),
  creditCardBillId: textualIdSchema.optional(),
  title: obligationTitleSchema,
  description: obligationDescriptionSchema.optional(),
  categoryId: textualIdSchema.optional(),
  accountId: textualIdSchema.optional(),
  context: obligationContextSchema.default("personal"),
  type: obligationTypeSchema,
  status: obligationStatusSchema.default("pending"),
  amount: moneyInCentsSchema,
  dueDate: dateStringSchema,
  paidAt: dateStringSchema.optional(),
  recurrence: recurrenceSchema.optional(),
  recurrenceJson: recurrenceJsonSchema.optional(),
  source: obligationSourceSchema.default("manual"),
});

export const updateObligationSchema = createObligationSchema.partial();

export const payObligationSchema = z.object({
  accountId: textualIdSchema.optional(),
  amount: moneyInCentsSchema.optional(),
  paidAt: dateStringSchema,
  note: z
    .string()
    .trim()
    .max(
      TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH,
      `Observação deve ter no máximo ${TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres`,
    )
    .optional(),
});

export const obligationFiltersSchema = z.object({
  type: obligationTypeSchema.optional(),
  status: obligationStatusSchema.optional(),
  context: obligationContextSchema.optional(),
  source: obligationSourceSchema.optional(),
  categoryId: textualIdSchema.optional(),
  accountId: textualIdSchema.optional(),
  search: z.string().trim().max(TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH).optional(),
  year: z.coerce.number().int("Ano deve ser inteiro").min(2020).max(2100).optional(),
  month: z.coerce.number().int("Mês deve ser inteiro").min(1).max(12).optional(),
  overdue: z.coerce.boolean().optional(),
});

export type CreateObligationInput = z.infer<typeof createObligationSchema>;
export type UpdateObligationInput = z.infer<typeof updateObligationSchema>;
export type PayObligationInput = z.infer<typeof payObligationSchema>;
export type ObligationFiltersInput = z.infer<typeof obligationFiltersSchema>;
