import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos");
const creditCardDaySchema = z.number().int("Dia deve ser inteiro").min(1, "Dia mínimo é 1").max(31, "Dia máximo é 31");
const accountNameSchema = z
  .string()
  .trim()
  .min(1, "Nome é obrigatório")
  .max(TEXT_LIMITS.ACCOUNT_NAME_MAX_LENGTH, `Nome deve ter no máximo ${TEXT_LIMITS.ACCOUNT_NAME_MAX_LENGTH} caracteres`);
const currencySchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.CURRENCY_CODE_MAX_LENGTH, `Moeda deve ter no máximo ${TEXT_LIMITS.CURRENCY_CODE_MAX_LENGTH} caracteres`);
const institutionSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.INSTITUTION_NAME_MAX_LENGTH, `Instituição deve ter no máximo ${TEXT_LIMITS.INSTITUTION_NAME_MAX_LENGTH} caracteres`);
const textualIdSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);

export const createAccountSchema = z.object({
  name: accountNameSchema,
  type: z.enum(["checking", "savings", "credit_card", "cash", "investment", "loan", "other"]),
  context: z.enum(["personal", "business"]),
  balance: moneyInCentsSchema.optional(),
  currency: currencySchema.optional(),
  institution: institutionSchema.optional(),
  creditCardOpeningDay: creditCardDaySchema.optional(),
  creditCardDueDay: creditCardDaySchema.optional(),
  creditCardPaymentDay: creditCardDaySchema.optional(),
  paymentAccountId: textualIdSchema.nullable().optional(),
  creditLimit: moneyInCentsSchema.nonnegative("Limite não pode ser negativo").optional(),
  isActive: z.boolean().optional(),
});

export const updateAccountSchema = createAccountSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
