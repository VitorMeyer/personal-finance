import { z } from "zod";
import { TEXT_LIMITS } from "./limits.ts";

export const financeContextSchema = z.enum(["personal", "business"]);

export const savingsGoalStatusSchema = z.enum(["active", "paused", "completed", "archived"]);

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").min(0, "Valor não pode ser negativo");
const textualIdSchema = z
  .string()
  .trim()
  .min(1, "ID é obrigatório")
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);
const savingsGoalNameSchema = z
  .string()
  .trim()
  .min(1, "Nome é obrigatório")
  .max(TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH, `Nome deve ter no máximo ${TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres`);
const optionalIsoDateStringSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH, `Data deve ter no máximo ${TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH} caracteres`);
const isoDateStringSchema = optionalIsoDateStringSchema.min(1, "Data é obrigatória");

export const budgetRecurrenceSchema = z.object({
  frequency: z.literal("monthly"),
  interval: z.number().int().positive().default(1),
  startsAt: isoDateStringSchema,
  endsAt: optionalIsoDateStringSchema.optional(),
  occurrences: z.number().int().positive().optional(),
});

export const budgetMonthParamsSchema = z.object({
  context: financeContextSchema,
  year: z.number().int("Ano deve ser inteiro").min(2020).max(2100),
  month: z.number().int("Mês deve ser inteiro").min(1).max(12),
});

export const categoryBudgetSchema = budgetMonthParamsSchema.extend({
  categoryId: textualIdSchema,
  categoryKind: z.enum(["income", "expense", "transfer"]).optional(),
  plannedAmount: moneyInCentsSchema,
  recurrence: budgetRecurrenceSchema.nullable().optional(),
}).refine(
  (data) => !data.recurrence || data.categoryKind === "income",
  { message: "Recorrência de orçamento é permitida apenas para renda", path: ["recurrence"] },
);

export const totalBudgetSchema = budgetMonthParamsSchema.extend({
  totalBudgetAmount: moneyInCentsSchema,
});

export const savingsGoalSchema = z.object({
  context: financeContextSchema,
  name: savingsGoalNameSchema,
  targetAmount: moneyInCentsSchema,
  currentSavedAmount: moneyInCentsSchema.default(0),
  dueDate: optionalIsoDateStringSchema.optional(),
  linkedAccountId: textualIdSchema.optional(),
  status: savingsGoalStatusSchema.default("active"),
});

export const updateSavingsGoalSchema = savingsGoalSchema.partial();

export const savingsGoalContributionSchema = budgetMonthParamsSchema.extend({
  goalId: textualIdSchema,
  plannedAmount: moneyInCentsSchema,
  actualAmount: moneyInCentsSchema.optional(),
});

export type BudgetMonthParamsInput = z.infer<typeof budgetMonthParamsSchema>;
export type BudgetRecurrenceInput = z.infer<typeof budgetRecurrenceSchema>;
export type CategoryBudgetInput = z.infer<typeof categoryBudgetSchema>;
export type TotalBudgetInput = z.infer<typeof totalBudgetSchema>;
export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
export type UpdateSavingsGoalInput = z.infer<typeof updateSavingsGoalSchema>;
export type SavingsGoalContributionInput = z.infer<typeof savingsGoalContributionSchema>;
