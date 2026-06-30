import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").positive("Valor deve ser positivo");
const textualIdSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);
const isoDateStringSchema = z
  .string()
  .trim()
  .min(1, "Data é obrigatória")
  .max(TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH, `Data deve ter no máximo ${TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH} caracteres`);
const optionalIsoDateStringSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH, `Data deve ter no máximo ${TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH} caracteres`);
const transactionTitleSchema = z
  .string()
  .trim()
  .min(1, "Título é obrigatório")
  .max(TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH, `Título deve ter no máximo ${TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH} caracteres`);
const transactionDescriptionSchema = z
  .string()
  .trim()
  .max(
    TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH,
    `Descrição deve ter no máximo ${TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres`,
  );
const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Categoria é obrigatória")
  .max(TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH, `Categoria deve ter no máximo ${TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH} caracteres`);
const payerSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.USER_NAME_MAX_LENGTH, `Pagador deve ter no máximo ${TEXT_LIMITS.USER_NAME_MAX_LENGTH} caracteres`);

export const recurrenceSchema = z.object({
  frequency: z.enum(["daily", "weekly", "monthly", "quarterly", "yearly"]),
  interval: z.number().int().positive().optional(),
  startsAt: isoDateStringSchema,
  endsAt: optionalIsoDateStringSchema.optional(),
  occurrences: z.number().int().positive().optional(),
});

export const installmentSchema = z.object({
  current: z.number().int().positive(),
  total: z.number().int().positive(),
  groupId: textualIdSchema.optional(),
});

export const reimbursementSchema = z.object({
  status: z.enum(["pending", "partial", "received", "not_reimbursable"]),
  expectedAmount: moneyInCentsSchema.optional(),
  receivedAmount: moneyInCentsSchema.optional(),
  dueDate: optionalIsoDateStringSchema.optional(),
  receivedAt: optionalIsoDateStringSchema.optional(),
  payer: payerSchema.optional(),
  linkedTransactionId: textualIdSchema.optional(),
});

export const createTransactionSchema = z.object({
  title: transactionTitleSchema,
  description: transactionDescriptionSchema.optional(),
  category: categoryNameSchema,
  categoryId: textualIdSchema.optional(),
  amount: moneyInCentsSchema,
  type: z.enum(["income", "expense"]),
  date: isoDateStringSchema,
  purchaseDate: isoDateStringSchema.optional(),
  context: z.enum(["personal", "business"]).optional(),
  accountId: textualIdSchema.optional(),
  creditCardBillId: textualIdSchema.optional(),
  installmentCount: z.number().int().positive().optional(),
  status: z.enum(["pending", "paid", "canceled"]).optional(),
  dueDate: optionalIsoDateStringSchema.optional(),
  paidAt: optionalIsoDateStringSchema.optional(),
  tagIds: z.array(textualIdSchema).optional(),
  recurrence: recurrenceSchema.optional(),
  installment: installmentSchema.optional(),
  reimbursement: reimbursementSchema.optional(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
