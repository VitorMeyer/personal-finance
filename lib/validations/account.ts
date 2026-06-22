import { z } from "zod";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos");

export const createAccountSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  type: z.enum(["checking", "savings", "credit_card", "cash", "investment", "loan", "other"]),
  context: z.enum(["personal", "business"]),
  balance: moneyInCentsSchema.optional(),
  currency: z.string().optional(),
  institution: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const updateAccountSchema = createAccountSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
