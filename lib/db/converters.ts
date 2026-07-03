import type {
  Account,
  Category,
  Tag,
  Transaction,
  Recurrence,
  Installment,
  Reimbursement,
  MonthlyBudget,
  Obligation,
  SavingsGoal,
  SavingsGoalContribution,
  CreditCardBill,
} from "@/types/finance";

type DbAccount = {
  id: string;
  name: string;
  type: string;
  context: string;
  balance: number;
  currency: string;
  institution: string | null;
  creditCardOpeningDay: number | null;
  creditCardDueDay: number | null;
  creditCardPaymentDay: number | null;
  paymentAccountId: string | null;
  creditLimit: number | null;
  isActive: boolean;
};

type DbCategory = {
  id: string;
  name: string;
  kind: string;
  context: string | null;
  parentId: string | null;
  color: string | null;
  icon: string | null;
};

type DbTag = {
  id: string;
  name: string;
  color: string | null;
};

type DbTransaction = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  categoryId: string | null;
  amount: number;
  type: string;
  date: string;
  context: string | null;
  accountId: string | null;
  importBatchId: string | null;
  importSource: string | null;
  creditCardBillId: string | null;
  installmentPlanId: string | null;
  installmentNumber: number | null;
  installmentCount: number | null;
  sourceTransactionId: string | null;
  projectionStatus: "projected" | "confirmed" | "reconciled" | "canceled" | null;
  purchaseDate: string | null;
  recurrenceJson: string | null;
  installmentJson: string | null;
  reimbursementJson: string | null;
};

type DbMonthlyBudget = {
  id: string;
  context: string;
  year: number;
  month: number;
  totalBudgetAmount: number;
  categoryId: string | null;
  plannedAmount: number;
  recurrenceJson: string | null;
  createdAt: string;
  updatedAt: string;
};

type DbObligation = {
  id: string;
  userId: string;
  transactionId: string | null;
  creditCardBillId: string | null;
  title: string;
  description: string | null;
  categoryId: string | null;
  accountId: string | null;
  context: string;
  type: string;
  status: string;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  recurrenceJson: string | null;
  source: string;
  createdAt: string;
  updatedAt: string;
};

type DbCreditCardBill = {
  id: string;
  userId: string;
  accountId: string;
  referenceYear: number;
  referenceMonth: number;
  openingDate: string;
  closingDate: string;
  dueDate: string;
  expectedPaymentDate: string;
  paidAt: string | null;
  status: string;
  totalAmount: number;
  paymentTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
};

type DbSavingsGoal = {
  id: string;
  context: string;
  name: string;
  targetAmount: number;
  currentSavedAmount: number;
  dueDate: string | null;
  linkedAccountId: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type DbSavingsGoalContribution = {
  id: string;
  goalId: string;
  context: string;
  year: number;
  month: number;
  plannedAmount: number;
  actualAmount: number | null;
  createdAt: string;
  updatedAt: string;
};

export function toAccount(row: DbAccount): Account {
  return {
    id: row.id,
    name: row.name,
    type: row.type as Account["type"],
    context: row.context as Account["context"],
    balance: row.balance,
    currency: row.currency,
    institution: row.institution ?? undefined,
    creditCardOpeningDay: row.creditCardOpeningDay ?? undefined,
    creditCardDueDay: row.creditCardDueDay ?? undefined,
    creditCardPaymentDay: row.creditCardPaymentDay ?? undefined,
    paymentAccountId: row.paymentAccountId ?? undefined,
    creditLimit: row.creditLimit ?? undefined,
    isActive: row.isActive,
  };
}

export function toCategory(row: DbCategory): Category {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind as Category["kind"],
    context: row.context as Category["context"],
    parentId: row.parentId ?? undefined,
    color: row.color ?? undefined,
    icon: row.icon ?? undefined,
  };
}

export function toTag(row: DbTag): Tag {
  return {
    id: row.id,
    name: row.name,
    color: row.color ?? undefined,
  };
}

export function toTransaction(row: DbTransaction, tagIds: string[]): Transaction {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    categoryId: row.categoryId ?? undefined,
    amount: row.amount,
    type: row.type as Transaction["type"],
    date: row.date,
    context: row.context as Transaction["context"],
    accountId: row.accountId ?? undefined,
    importBatchId: row.importBatchId ?? undefined,
    importSource: row.importSource ?? undefined,
    creditCardBillId: row.creditCardBillId ?? undefined,
    installmentPlanId: row.installmentPlanId ?? undefined,
    installmentNumber: row.installmentNumber ?? undefined,
    installmentCount: row.installmentCount ?? undefined,
    sourceTransactionId: row.sourceTransactionId ?? undefined,
    projectionStatus: row.projectionStatus ?? undefined,
    purchaseDate: row.purchaseDate ?? undefined,
    tagIds: tagIds.length > 0 ? tagIds : undefined,
    recurrence: row.recurrenceJson
      ? (JSON.parse(row.recurrenceJson) as Recurrence)
      : undefined,
    installment: row.installmentJson
      ? (JSON.parse(row.installmentJson) as Installment)
      : undefined,
    reimbursement: row.reimbursementJson
      ? (JSON.parse(row.reimbursementJson) as Reimbursement)
      : undefined,
  };
}

export function toMonthlyBudget(row: DbMonthlyBudget): MonthlyBudget {
  return {
    id: row.id,
    context: row.context as MonthlyBudget["context"],
    year: row.year,
    month: row.month,
    totalBudgetAmount: row.totalBudgetAmount,
    categoryId: row.categoryId ?? undefined,
    plannedAmount: row.plannedAmount,
    recurrence: row.recurrenceJson
      ? (JSON.parse(row.recurrenceJson) as Recurrence)
      : undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toObligation(row: DbObligation): Obligation {
  return {
    id: row.id,
    userId: row.userId,
    transactionId: row.transactionId,
    creditCardBillId: row.creditCardBillId,
    title: row.title,
    description: row.description ?? undefined,
    categoryId: row.categoryId ?? undefined,
    accountId: row.accountId ?? undefined,
    context: row.context as Obligation["context"],
    type: row.type as Obligation["type"],
    status: row.status as Obligation["status"],
    amount: row.amount,
    dueDate: row.dueDate,
    paidAt: row.paidAt,
    recurrence: row.recurrenceJson
      ? (JSON.parse(row.recurrenceJson) as Recurrence)
      : undefined,
    source: row.source as Obligation["source"],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toCreditCardBill(row: DbCreditCardBill): CreditCardBill {
  return {
    ...row,
    status: row.status as CreditCardBill["status"],
  };
}

export function toSavingsGoal(row: DbSavingsGoal): SavingsGoal {
  return {
    id: row.id,
    context: row.context as SavingsGoal["context"],
    name: row.name,
    targetAmount: row.targetAmount,
    currentSavedAmount: row.currentSavedAmount,
    dueDate: row.dueDate ?? undefined,
    linkedAccountId: row.linkedAccountId ?? undefined,
    status: row.status as SavingsGoal["status"],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toSavingsGoalContribution(row: DbSavingsGoalContribution): SavingsGoalContribution {
  return {
    id: row.id,
    goalId: row.goalId,
    context: row.context as SavingsGoalContribution["context"],
    year: row.year,
    month: row.month,
    plannedAmount: row.plannedAmount,
    actualAmount: row.actualAmount ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
