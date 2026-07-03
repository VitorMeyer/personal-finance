import type { Category, FinanceContext, MonthlyBudget, Obligation, Recurrence, SavingsGoal, SavingsGoalContribution } from "@/types/finance";

export type BudgetIncomeRecurrence = Recurrence & {
  frequency: "monthly";
};

export type ProjectedIncomeBudget = MonthlyBudget & {
  isRecurringProjection: true;
  sourceBudgetId: string;
};

export type BudgetIncomeBudget = MonthlyBudget | ProjectedIncomeBudget;

export type BudgetPlanCategory = {
  category: Category;
  budget: MonthlyBudget | null;
  spentAmount: number;
  committedAmount?: number;
  projectedAmount?: number;
  realisticRemainingAmount?: number;
};

export type BudgetPlanIncomeSource = {
  category: Category;
  budget: BudgetIncomeBudget | null;
  receivedAmount: number;
};

export type BudgetPlanResult = {
  header: MonthlyBudget | null;
  categoryBudgets: MonthlyBudget[];
  incomeSources: BudgetPlanIncomeSource[];
  categories: BudgetPlanCategory[];
  savingsContributions: SavingsGoalContribution[];
  savingsGoals: SavingsGoal[];
  /** Contas a pagar for the selected month (payable, excluding canceled). */
  obligations?: BudgetMonthObligation[];
  /** Contas a receber (renda) for the selected month (receivable, excluding canceled). */
  receivableObligations?: BudgetMonthObligation[];
};

export type CopyMonthResult = {
  copied: number;
  skipped: number;
};

/** Obligation subset exposed in the budget API. Excludes internal DB fields. */
export type BudgetMonthObligation = Pick<
  Obligation,
  "id" | "title" | "type" | "status" | "amount" | "dueDate" | "context"
> & {
  description?: string | null;
  categoryId?: string | null;
  accountId?: string | null;
  paidAt?: string | null;
  isVirtualProjection?: boolean;
  sourceObligationId?: string;
  projectionKey?: string;
};

/** Obligations layer injected into the budget GET payload. */
export type BudgetMonthObligationsPayload = {
  /** Contas a pagar for the selected month (payable, excluding canceled). */
  obligations: BudgetMonthObligation[];
  /** Contas a receber (renda) for the selected month (receivable, excluding canceled). */
  receivableObligations: BudgetMonthObligation[];
};

/** Budget month parameters (used for validation across the budget API). */
export type BudgetMonthParams = {
  context: FinanceContext;
  year: number;
  month: number;
};
