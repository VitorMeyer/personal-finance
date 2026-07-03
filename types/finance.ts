import type { accounts, creditCardBills, obligations, transactions } from "@/lib/db/schema";

export type Trend = "positive" | "negative" | "neutral";

type DbAccount = typeof accounts.$inferSelect;
type DbTransaction = typeof transactions.$inferSelect;

export type DbObligation = typeof obligations.$inferSelect;
export type NewDbObligation = typeof obligations.$inferInsert;
export type DbCreditCardBill = typeof creditCardBills.$inferSelect;
export type NewDbCreditCardBill = typeof creditCardBills.$inferInsert;

export type TransactionType = DbTransaction["type"];

export type FinanceContext = NonNullable<DbTransaction["context"]>;

export type AccountType = DbAccount["type"];

export type ObligationType = DbObligation["type"];

export type ObligationStatus = DbObligation["status"];

export type CreditCardBillStatus = DbCreditCardBill["status"];

export type Account = {
  id: DbAccount["id"];
  name: DbAccount["name"];
  type: DbAccount["type"];
  context: DbAccount["context"];
  /** Monetary amount stored as integer cents. */
  balance: DbAccount["balance"];
  currency: DbAccount["currency"];
  institution?: NonNullable<DbAccount["institution"]>;
  creditCardOpeningDay?: NonNullable<DbAccount["creditCardOpeningDay"]>;
  creditCardDueDay?: NonNullable<DbAccount["creditCardDueDay"]>;
  creditCardPaymentDay?: NonNullable<DbAccount["creditCardPaymentDay"]>;
  paymentAccountId?: NonNullable<DbAccount["paymentAccountId"]>;
  /** Monetary amount stored as integer cents. */
  creditLimit?: NonNullable<DbAccount["creditLimit"]>;
  isActive?: DbAccount["isActive"];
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
  id: DbTransaction["id"];
  title: DbTransaction["title"];
  description?: NonNullable<DbTransaction["description"]>;
  category: DbTransaction["category"];
  categoryId?: NonNullable<DbTransaction["categoryId"]>;
  /** Monetary amount stored as integer cents. */
  amount: DbTransaction["amount"];
  type: DbTransaction["type"];
  date: DbTransaction["date"];
  context?: NonNullable<DbTransaction["context"]>;
  accountId?: NonNullable<DbTransaction["accountId"]>;
  tagIds?: string[];
  importBatchId?: NonNullable<DbTransaction["importBatchId"]>;
  importSource?: NonNullable<DbTransaction["importSource"]>;
  creditCardBillId?: NonNullable<DbTransaction["creditCardBillId"]>;
  installmentPlanId?: NonNullable<DbTransaction["installmentPlanId"]>;
  installmentNumber?: NonNullable<DbTransaction["installmentNumber"]>;
  installmentCount?: NonNullable<DbTransaction["installmentCount"]>;
  sourceTransactionId?: NonNullable<DbTransaction["sourceTransactionId"]>;
  projectionStatus?: NonNullable<DbTransaction["projectionStatus"]>;
  purchaseDate?: NonNullable<DbTransaction["purchaseDate"]>;
  recurrence?: Recurrence;
  installment?: Installment;
  reimbursement?: Reimbursement;
  obligationOrigin?: {
    id?: string;
    title: string;
    type: "payable" | "receivable";
  };
};

export type Obligation = Omit<DbObligation, "description" | "categoryId" | "accountId" | "recurrenceJson"> & {
  title: DbObligation["title"];
  description?: NonNullable<DbObligation["description"]>;
  categoryId?: NonNullable<DbObligation["categoryId"]>;
  accountId?: NonNullable<DbObligation["accountId"]>;
  context: DbObligation["context"];
  recurrence?: Recurrence;
  source: DbObligation["source"];
};

export type NewObligation = NewDbObligation;

export type CreditCardBill = DbCreditCardBill;

export type NewCreditCardBill = NewDbCreditCardBill;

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
  recurrence?: Recurrence;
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
