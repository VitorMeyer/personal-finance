import { z } from "zod";

export const financeContextSchema = z.enum(["personal", "business"]);

export const savingsGoalStatusSchema = z.enum(["active", "paused", "completed", "archived"]);

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").min(0, "Valor não pode ser negativo");

export const budgetMonthParamsSchema = z.object({
  context: financeContextSchema,
  year: z.number().int("Ano deve ser inteiro").min(2020).max(2100),
  month: z.number().int("Mês deve ser inteiro").min(1).max(12),
});

export const categoryBudgetSchema = budgetMonthParamsSchema.extend({
  categoryId: z.string().min(1, "Categoria é obrigatória"),
  plannedAmount: moneyInCentsSchema,
});

export const totalBudgetSchema = budgetMonthParamsSchema.extend({
  totalBudgetAmount: moneyInCentsSchema,
});

export const savingsGoalSchema = z.object({
  context: financeContextSchema,
  name: z.string().min(1, "Nome é obrigatório"),
  targetAmount: moneyInCentsSchema,
  currentSavedAmount: moneyInCentsSchema.default(0),
  dueDate: z.string().optional(),
  linkedAccountId: z.string().optional(),
  status: savingsGoalStatusSchema.default("active"),
});

export const updateSavingsGoalSchema = savingsGoalSchema.partial();

export const savingsGoalContributionSchema = budgetMonthParamsSchema.extend({
  goalId: z.string().min(1, "Meta é obrigatória"),
  plannedAmount: moneyInCentsSchema,
  actualAmount: moneyInCentsSchema.optional(),
});

export type BudgetMonthParamsInput = z.infer<typeof budgetMonthParamsSchema>;
export type CategoryBudgetInput = z.infer<typeof categoryBudgetSchema>;
export type TotalBudgetInput = z.infer<typeof totalBudgetSchema>;
export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
export type UpdateSavingsGoalInput = z.infer<typeof updateSavingsGoalSchema>;
export type SavingsGoalContributionInput = z.infer<typeof savingsGoalContributionSchema>;
