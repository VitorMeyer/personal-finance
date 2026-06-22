import type { FinanceContext } from "@/types/finance";

export const FINANCIAL_CONTEXT_STORAGE_KEY = "personal-finance-context";
export const FINANCIAL_CONTEXT_CHANGE_EVENT = "personal-finance-context-change";

export const DEFAULT_FINANCIAL_CONTEXT: FinanceContext = "personal";

export const isFinanceContext = (value: string | null): value is FinanceContext =>
  value === "business" || value === "personal";

export const resolveStoredFinanceContext = (storedContext: string | null): FinanceContext =>
  isFinanceContext(storedContext) ? storedContext : DEFAULT_FINANCIAL_CONTEXT;
