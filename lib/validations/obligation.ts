import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").positive("Valor deve ser positivo");
const dateStringSchema = z.coerce.date({ error: "Data inválida" }).transform((date) => date.toISOString());
const textualIdSchema = z
  .string()
  .trim()
  .min(1, "ID é obrigatório")
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);

export const obligationTypeSchema = z.enum(["payable", "receivable"]);
export const obligationStatusSchema = z.enum(["pending", "paid", "canceled"]);

export const createObligationSchema = z.object({
    transactionId: textualIdSchema.optional(),
    creditCardBillId: textualIdSchema.optional(),
    type: obligationTypeSchema,
    status: obligationStatusSchema.default("pending"),
    amount: moneyInCentsSchema,
    dueDate: dateStringSchema,
    paidAt: dateStringSchema.optional(),
  });

export const updateObligationSchema = createObligationSchema.partial();

export const obligationFiltersSchema = z.object({
  type: obligationTypeSchema.optional(),
  status: obligationStatusSchema.optional(),
  year: z.coerce.number().int("Ano deve ser inteiro").min(2020).max(2100).optional(),
  month: z.coerce.number().int("Mês deve ser inteiro").min(1).max(12).optional(),
  overdue: z.coerce.boolean().optional(),
});

export type CreateObligationInput = z.infer<typeof createObligationSchema>;
export type UpdateObligationInput = z.infer<typeof updateObligationSchema>;
export type ObligationFiltersInput = z.infer<typeof obligationFiltersSchema>;
