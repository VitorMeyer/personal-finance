import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").min(0, "Valor não pode ser negativo");
const dateStringSchema = z.coerce.date({ error: "Data inválida" }).transform((date) => date.toISOString());
const textualIdSchema = z
  .string()
  .trim()
  .min(1, "ID é obrigatório")
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);

export const creditCardBillStatusSchema = z.enum(["open", "closed", "pending", "paid", "canceled"]);

export const createCreditCardBillSchema = z.object({
    accountId: textualIdSchema,
    referenceYear: z.number().int("Ano deve ser inteiro").min(2020).max(2100),
    referenceMonth: z.number().int("Mês deve ser inteiro").min(1).max(12),
    openingDate: dateStringSchema,
    closingDate: dateStringSchema,
    dueDate: dateStringSchema,
    expectedPaymentDate: dateStringSchema,
    paidAt: dateStringSchema.optional(),
    status: creditCardBillStatusSchema.default("open"),
    totalAmount: moneyInCentsSchema.default(0),
    paymentTransactionId: textualIdSchema.optional(),
  });

export const updateCreditCardBillSchema = createCreditCardBillSchema.partial();

export const closeCreditCardBillSchema = z.object({
  closingDate: dateStringSchema.optional(),
});

export const payCreditCardBillSchema = z.object({
  paidAt: dateStringSchema,
  paymentTransactionId: textualIdSchema.optional(),
});

export const creditCardBillFiltersSchema = z.object({
  accountId: textualIdSchema.optional(),
  status: creditCardBillStatusSchema.optional(),
  year: z.coerce.number().int("Ano deve ser inteiro").min(2020).max(2100).optional(),
  month: z.coerce.number().int("Mês deve ser inteiro").min(1).max(12).optional(),
});

export type CreateCreditCardBillInput = z.infer<typeof createCreditCardBillSchema>;
export type UpdateCreditCardBillInput = z.infer<typeof updateCreditCardBillSchema>;
export type CloseCreditCardBillInput = z.infer<typeof closeCreditCardBillSchema>;
export type PayCreditCardBillInput = z.infer<typeof payCreditCardBillSchema>;
export type CreditCardBillFiltersInput = z.infer<typeof creditCardBillFiltersSchema>;
