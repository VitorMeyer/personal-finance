export type Trend = "positive" | "negative" | "neutral";

export type TransactionType = "income" | "expense";

export type FinanceContext = "personal" | "business";

export type AccountType =
  | "checking"
  | "savings"
  | "credit_card"
  | "cash"
  | "investment"
  | "loan"
  | "other";

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  context: FinanceContext;
  /** Monetary amount stored as integer cents. */
  balance: number;
  currency: string;
  institution?: string;
  isActive?: boolean;
};

export type CategoryKind = TransactionType | "transfer";

export type Category = {
  id: string;
  name: string;
  kind: CategoryKind;
  context?: FinanceContext;
  parentId?: string;
  color?: string;
  icon?: string;
};

export type Tag = {
  id: string;
  name: string;
  color?: string;
};

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

export type Recurrence = {
  frequency: RecurrenceFrequency;
  interval?: number;
  startsAt: string;
  endsAt?: string;
  occurrences?: number;
};

export type Installment = {
  current: number;
  total: number;
  groupId?: string;
};

export type ReimbursementStatus = "pending" | "partial" | "received" | "not_reimbursable";

export type Reimbursement = {
  status: ReimbursementStatus;
  /** Monetary amount stored as integer cents. */
  expectedAmount?: number;
  /** Monetary amount stored as integer cents. */
  receivedAmount?: number;
  dueDate?: string;
  receivedAt?: string;
  payer?: string;
  linkedTransactionId?: string;
};

export type Transaction = {
  id: string;
  title: string;
  description?: string;
  category: string;
  categoryId?: string;
  /** Monetary amount stored as integer cents. */
  amount: number;
  type: TransactionType;
  date: string;
  context?: FinanceContext;
  accountId?: string;
  tagIds?: string[];
  importBatchId?: string;
  importSource?: string;
  recurrence?: Recurrence;
  installment?: Installment;
  reimbursement?: Reimbursement;
};

export type FinancialMetric = {
  id: string;
  label: string;
  /** Monetary amount stored as integer cents. */
  value: number;
  trend: Trend;
  helperText: string;
};

export type PortfolioSummary = {
  /** Monetary amount stored as integer cents. */
  total: number;
  /** Monetary amount stored as integer cents. */
  monthlyChange: number;
  monthlyChangePercent: number;
  /** Monetary amounts stored as integer cents. */
  chartPoints: number[];
};

export type SpendingBreakdownItem = {
  id: string;
  label: string;
  /** Monetary amount stored as integer cents. */
  amount: number;
  transactionCount: number;
  percentOfTotal: number;
};

export type RecurringInsightSummary = {
  count: number;
  /** Monetary amount stored as integer cents. */
  monthlyExpenseTotal: number;
  /** Monetary amount stored as integer cents. */
  monthlyIncomeTotal: number;
};

export type InstallmentInsightSummary = {
  count: number;
  /** Monetary amount stored as integer cents. */
  openAmount: number;
  /** Monetary amount stored as integer cents. */
  remainingAmount: number;
};

export type ReimbursementInsightSummary = {
  /** Monetary amount stored as integer cents. */
  pendingAmount: number;
  /** Monetary amount stored as integer cents. */
  receivedAmount: number;
  overdueCount: number;
};

export type TransactionInsightSummary = {
  recurring: RecurringInsightSummary;
  installments: InstallmentInsightSummary;
  reimbursements: ReimbursementInsightSummary;
};

export type MonthlyBudget = {
  id: string;
  context: FinanceContext;
  year: number;
  month: number;
  /** Monetary amount stored as integer cents. */
  totalBudgetAmount: number;
  categoryId?: string;
  /** Monetary amount stored as integer cents. */
  plannedAmount: number;
  createdAt: string;
  updatedAt: string;
};

export type SavingsGoalStatus = "active" | "paused" | "completed" | "archived";

export type SavingsGoal = {
  id: string;
  context: FinanceContext;
  name: string;
  /** Monetary amount stored as integer cents. */
  targetAmount: number;
  /** Monetary amount stored as integer cents. */
  currentSavedAmount: number;
  dueDate?: string;
  linkedAccountId?: string;
  status: SavingsGoalStatus;
  createdAt: string;
  updatedAt: string;
};

export type SavingsGoalContribution = {
  id: string;
  goalId: string;
  context: FinanceContext;
  year: number;
  month: number;
  /** Monetary amount stored as integer cents. */
  plannedAmount: number;
  /** Monetary amount stored as integer cents. */
  actualAmount?: number;
  createdAt: string;
  updatedAt: string;
};
