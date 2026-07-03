import { logAuditEvent } from "../audit.ts";
import { getBudgetImpactItems, type BudgetImpactItem } from "../finance/budget-impact.ts";
import { getProjectedCashflow, getRealizedCashflow, type CashflowSummary } from "../finance/cashflow.ts";
import { isDateInMonth } from "../finance/dates.ts";
import { projectObligationsForMonth } from "../finance/recurring-obligations.ts";
import { getProjectedIncomeBudgetForMonth } from "../budgets/calculations.ts";
import { db } from "./client.ts";
import { getCreditCardBillById, getCreditCardBills } from "./credit-card-bills.ts";
import {
  accounts,
  categories,
  tags,
  transactions,
  transactionTags,
  importBatches,
  monthlyBudgets,
  savingsGoals,
  savingsGoalContributions,
} from "./schema.ts";
import { getObligations } from "./obligations.ts";
import {
  toAccount,
  toCategory,
  toTag,
  toTransaction,
  toMonthlyBudget,
  toSavingsGoal,
  toSavingsGoalContribution,
} from "./converters.ts";
import type { Account, Category, FinanceContext, MonthlyBudget, Obligation, SavingsGoal, SavingsGoalContribution, Tag, Transaction } from "@/types/finance";
import type { StatementBalanceUpdateEligibility, StatementMetadata } from "@/types/import";
import type {
  BudgetMonthParamsInput,
  CategoryBudgetInput,
  SavingsGoalContributionInput,
  SavingsGoalInput,
  TotalBudgetInput,
  UpdateSavingsGoalInput,
} from "@/lib/validations/budget";
import type { BudgetMonthObligation, BudgetPlanResult, CopyMonthResult } from "@/lib/budgets/types";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";

export {
  createObligation,
  getObligationById,
  getObligations,
  ObligationOwnershipError,
  payObligation,
  updateObligation,
} from "./obligations.ts";
export type { PayObligationResult } from "./obligations.ts";

export {
  CreditCardBillOwnershipError,
  createCreditCardBill,
  getCreditCardBillById,
  getCreditCardBills,
  getCreditCardBillWithTransactions,
  updateCreditCardBill,
} from "./credit-card-bills.ts";

const createId = (prefix: string) => `${prefix}-${randomUUID()}`;

const nowIso = () => new Date().toISOString();

const toRecurrenceJson = (recurrence: CategoryBudgetInput["recurrence"]) => (
  recurrence ? JSON.stringify(recurrence) : null
);

const toBudgetMonthObligation = (obligation: Pick<
  Obligation,
  "id" | "title" | "type" | "status" | "amount" | "dueDate" | "context" | "description" | "categoryId" | "accountId" | "paidAt"
>): BudgetMonthObligation => ({
  id: obligation.id,
  title: obligation.title,
  type: obligation.type,
  status: obligation.status,
  amount: obligation.amount,
  dueDate: obligation.dueDate,
  context: obligation.context,
  description: obligation.description ?? null,
  categoryId: obligation.categoryId ?? null,
  accountId: obligation.accountId ?? null,
  paidAt: obligation.paidAt ?? null,
});

const getMaterializedObligationKey = (obligation: Pick<
  BudgetMonthObligation,
  "title" | "type" | "amount" | "dueDate" | "categoryId"
>): string => [
  obligation.title,
  obligation.type,
  obligation.amount,
  obligation.dueDate.slice(0, 10),
  obligation.categoryId ?? "",
].join("|");

const omitMaterializedProjections = (
  realObligations: readonly BudgetMonthObligation[],
  projectedObligations: readonly BudgetMonthObligation[],
): BudgetMonthObligation[] => {
  const materializedKeys = new Set(realObligations.map(getMaterializedObligationKey));

  return projectedObligations.filter((projection) => !materializedKeys.has(getMaterializedObligationKey(projection)));
};

const splitBudgetMonthObligations = (obligations: readonly BudgetMonthObligation[]) => ({
  obligations: obligations.filter((obligation) => obligation.type === "payable"),
  receivableObligations: obligations.filter((obligation) => obligation.type === "receivable"),
});

const getCommittedAmountForCategory = (
  obligations: readonly BudgetMonthObligation[],
  category: Category,
): number => obligations
  .filter((obligation) => obligation.type === "payable")
  .filter((obligation) => obligation.status === "pending")
  .filter((obligation) => obligation.categoryId === category.id)
  .reduce((total, obligation) => total + obligation.amount, 0);

const getProjectedAmountForCategory = (
  obligations: readonly BudgetMonthObligation[],
  category: Category,
): number => obligations
  .filter((obligation) => obligation.type === "payable")
  .filter((obligation) => obligation.status === "pending")
  .filter((obligation) => obligation.isVirtualProjection)
  .filter((obligation) => obligation.categoryId === category.id)
  .reduce((total, obligation) => total + obligation.amount, 0);

export class AccountValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountValidationError";
  }
}

export class CategoryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CategoryValidationError";
  }
}

export class FinancialOwnershipError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FinancialOwnershipError";
  }
}

const logDataMutation = async (
  userId: string,
  action: "CREATE" | "UPDATE" | "DELETE",
  resourceType: string,
  resourceId: string,
  details?: Record<string, unknown>,
) => {
  await logAuditEvent({ userId, action, resourceType, resourceId, details });
};

const getPreviousMonth = (year: number, month: number) =>
  month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };

export async function getAllAccounts(userId: string): Promise<Account[]> {
  const rows = await db.select().from(accounts).where(eq(accounts.userId, userId));
  return rows.map(toAccount);
}

export async function getAllCategories(userId: string): Promise<Category[]> {
  const rows = await db.select().from(categories).where(eq(categories.userId, userId));
  return rows.map(toCategory);
}

export async function ensureUncategorizedCategory(userId: string): Promise<Category> {
  const rows = await db
    .select()
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.name, "Não classificado")))
    .limit(1);

  if (rows.length > 0) return toCategory(rows[0]);

  const id = createId("cat");
  const timestamp = nowIso();
  await db.insert(categories).values({
    id,
    userId,
    name: "Não classificado",
    kind: "expense",
    context: null,
    parentId: null,
    color: null,
    icon: null,
  });
  const [created] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  return toCategory(created);
}

export async function getAllTags(userId: string): Promise<Tag[]> {
  const rows = await db.select().from(tags).where(eq(tags.userId, userId));
  return rows.map(toTag);
}

type TransactionRow = typeof transactions.$inferSelect;

const groupTransactionTags = (rows: { transaction: TransactionRow; tagId: string | null }[]) => {
  const txnMap = new Map<string, { row: TransactionRow; tagIds: string[] }>();

  for (const { transaction: txn, tagId } of rows) {
    const entry = txnMap.get(txn.id);
    if (entry) {
      if (tagId) entry.tagIds.push(tagId);
    } else {
      txnMap.set(txn.id, { row: txn, tagIds: tagId ? [tagId] : [] });
    }
  }

  return Array.from(txnMap.values()).map(({ row, tagIds }) =>
    toTransaction(row, tagIds),
  );
};

export async function getAllTransactions(userId: string): Promise<Transaction[]> {
  const rows = await db
    .select({ transaction: transactions, tagId: transactionTags.tagId })
    .from(transactions)
    .leftJoin(transactionTags, eq(transactions.id, transactionTags.transactionId))
    .where(eq(transactions.userId, userId));

  return groupTransactionTags(rows);
}

export async function getTransactionsPaginated(
  userId: string,
  limit: number,
  offset: number,
): Promise<{ transactions: Transaction[]; total: number }> {
  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(transactions)
    .where(eq(transactions.userId, userId));

  const total = Number(countResult?.count ?? 0);

  const txnIds = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(sql`${transactions.date} DESC`)
    .limit(limit)
    .offset(offset);

  if (!txnIds.length) return { transactions: [], total };

  const idSet = txnIds.map((r) => r.id);

  const rows = await db
    .select({ transaction: transactions, tagId: transactionTags.tagId })
    .from(transactions)
    .leftJoin(transactionTags, eq(transactions.id, transactionTags.transactionId))
    .where(and(eq(transactions.userId, userId), inArray(transactions.id, idSet)));

  const txns = groupTransactionTags(rows).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return { transactions: txns, total };
}

export async function getTransactionById(userId: string, id: string): Promise<Transaction | null> {
  const rows = await db
    .select({ transaction: transactions, tagId: transactionTags.tagId })
    .from(transactions)
    .leftJoin(transactionTags, eq(transactions.id, transactionTags.transactionId))
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));

  const grouped = groupTransactionTags(rows);

  return grouped[0] ?? null;
}

type CreateTransactionData = {
  title: string;
  description?: string;
  category: string;
  categoryId?: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  context?: "personal" | "business";
  accountId?: string;
  creditCardBillId?: string;
  tagIds?: string[];
  importBatchId?: string;
  importSource?: string;
  recurrenceJson?: string;
  installmentJson?: string;
  reimbursementJson?: string;
};

async function assertTransactionLinkOwnership(userId: string, data: {
  accountId?: string;
  categoryId?: string;
  creditCardBillId?: string;
  tagIds?: string[];
}): Promise<void> {
  if (data.accountId && !(await getAccountById(userId, data.accountId))) {
    throw new FinancialOwnershipError("Conta não encontrada");
  }

  if (data.categoryId && !(await getCategoryById(userId, data.categoryId))) {
    throw new FinancialOwnershipError("Categoria não encontrada");
  }

  if (data.creditCardBillId && !(await getCreditCardBillById(userId, data.creditCardBillId))) {
    throw new FinancialOwnershipError("Fatura não encontrada");
  }

  if (data.tagIds?.length) {
    const uniqueTagIds = Array.from(new Set(data.tagIds));
    const ownedTags = await db
      .select({ id: tags.id })
      .from(tags)
      .where(and(eq(tags.userId, userId), inArray(tags.id, uniqueTagIds)));

    if (ownedTags.length !== uniqueTagIds.length) {
      throw new FinancialOwnershipError("Tag não encontrada");
    }
  }
}

export async function createTransaction(userId: string, data: CreateTransactionData): Promise<Transaction> {
  await assertTransactionLinkOwnership(userId, data);

  const id = createId("txn");

  await db.insert(transactions).values({
    id,
    userId,
    title: data.title,
    description: data.description ?? null,
    category: data.category,
    categoryId: data.categoryId ?? null,
    amount: data.amount,
    type: data.type,
    date: data.date,
    context: data.context ?? null,
    accountId: data.accountId ?? null,
    importBatchId: data.importBatchId ?? null,
    importSource: data.importSource ?? null,
    creditCardBillId: data.creditCardBillId ?? null,
    recurrenceJson: data.recurrenceJson ?? null,
    installmentJson: data.installmentJson ?? null,
    reimbursementJson: data.reimbursementJson ?? null,
  });

  if (data.tagIds) {
    for (const tagId of data.tagIds) {
      await db.insert(transactionTags).values({ transactionId: id, tagId });
    }
  }

  await logDataMutation(userId, "CREATE", "transaction", id);

  const transaction = await getTransactionById(userId, id);
  if (!transaction) throw new Error("Created transaction not found");

  if (data.installmentJson) {
    try {
      const installment: { current: number; total: number; groupId?: string } =
        JSON.parse(data.installmentJson);

      if (installment.total > 1 && installment.current < installment.total) {
        let categoryId = data.categoryId;

        // Fallback: try to find category by name if no categoryId
        if (!categoryId) {
          const userCategories = await getAllCategories(userId);
          const matched = userCategories.find(
            (c) => c.name.toLowerCase() === data.category.toLowerCase(),
          );
          categoryId = matched?.id;
        }

        if (categoryId) {
          const context = data.context ?? "personal";

          const baseMonth = (() => {
            const d = new Date(`${data.date}T00:00:00.000Z`);
            return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
          })();

          // First installment is the base month itself, future ones follow
          for (let i = 1; i <= installment.total; i++) {
            // Skip if this is the current installment (already handled by the base month's transaction)
            // We only create budgets for future installments (i > current)
            if (i <= installment.current) continue;

            const offset = i - installment.current;
            const futureDate = new Date(Date.UTC(baseMonth.year, baseMonth.month - 1 + offset, 1));
            const futureYear = futureDate.getUTCFullYear();
            const futureMonth = futureDate.getUTCMonth() + 1;

            await ensureCategoryBudgetForMonth(
              userId,
              context,
              futureYear,
              futureMonth,
              categoryId,
              data.amount,
            );
          }
        }
      }
    } catch {
      // Ignore invalid JSON
    }
  }

  return transaction;
}

type UpdateTransactionData = {
  title?: string;
  description?: string;
  category?: string;
  categoryId?: string;
  amount?: number;
  type?: "income" | "expense";
  date?: string;
  context?: "personal" | "business";
  accountId?: string;
  creditCardBillId?: string;
  tagIds?: string[];
  recurrenceJson?: string;
  installmentJson?: string;
  reimbursementJson?: string;
};

export async function updateTransaction(
  userId: string,
  id: string,
  data: UpdateTransactionData,
): Promise<Transaction | null> {
  const existing = await getTransactionById(userId, id);
  if (!existing) return null;

  await assertTransactionLinkOwnership(userId, data);

  const updates: Record<string, unknown> = {};
  if (data.title !== undefined) updates.title = data.title;
  if (data.description !== undefined) updates.description = data.description;
  if (data.category !== undefined) updates.category = data.category;
  if (data.categoryId !== undefined) updates.categoryId = data.categoryId;
  if (data.amount !== undefined) updates.amount = data.amount;
  if (data.type !== undefined) updates.type = data.type;
  if (data.date !== undefined) updates.date = data.date;
  if (data.context !== undefined) updates.context = data.context;
  if (data.accountId !== undefined) updates.accountId = data.accountId;
  if (data.creditCardBillId !== undefined) updates.creditCardBillId = data.creditCardBillId;
  if (data.recurrenceJson !== undefined) updates.recurrenceJson = data.recurrenceJson;
  if (data.installmentJson !== undefined) updates.installmentJson = data.installmentJson;
  if (data.reimbursementJson !== undefined) updates.reimbursementJson = data.reimbursementJson;

  if (Object.keys(updates).length > 0) {
    await db.update(transactions)
      .set(updates)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  }

  if (data.tagIds !== undefined) {
    await db.delete(transactionTags).where(eq(transactionTags.transactionId, id));
    for (const tagId of data.tagIds) {
      await db.insert(transactionTags).values({ transactionId: id, tagId });
    }
  }

  await logDataMutation(userId, "UPDATE", "transaction", id, { fields: Object.keys(updates) });

  const updated = await getTransactionById(userId, id);

  if (data.installmentJson && updated) {
    try {
      const installment: { current: number; total: number; groupId?: string } =
        JSON.parse(data.installmentJson);

      if (installment.total > 1 && installment.current < installment.total) {
        let categoryId = data.categoryId ?? existing.categoryId;

        if (!categoryId) {
          const userCategories = await getAllCategories(userId);
          const categoryName = data.category ?? existing.category;
          const matched = userCategories.find(
            (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
          );
          categoryId = matched?.id;
        }

        if (categoryId) {
          const context = data.context ?? existing.context ?? "personal";
          const baseMonth = (() => {
            const d = new Date(`${updated.date}T00:00:00.000Z`);
            return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
          })();

          for (let i = 1; i <= installment.total; i++) {
            if (i <= installment.current) continue;
            const offset = i - installment.current;
            const futureDate = new Date(Date.UTC(baseMonth.year, baseMonth.month - 1 + offset, 1));
            const futureYear = futureDate.getUTCFullYear();
            const futureMonth = futureDate.getUTCMonth() + 1;

            await ensureCategoryBudgetForMonth(
              userId,
              context,
              futureYear,
              futureMonth,
              categoryId,
              data.amount ?? updated.amount,
            );
          }
        }
      }
    } catch {
      // Ignore invalid JSON
    }
  }

  return updated;
}

export async function deleteTransaction(userId: string, id: string): Promise<boolean> {
  const existing = await getTransactionById(userId, id);
  if (!existing) return false;
  await db.delete(transactionTags).where(eq(transactionTags.transactionId, id));
  await db.delete(transactions).where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  await logDataMutation(userId, "DELETE", "transaction", id);
  return true;
}

// Account CRUD

export async function getAccountById(userId: string, id: string): Promise<Account | null> {
  const [row] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, id), eq(accounts.userId, userId)))
    .limit(1);
  return row ? toAccount(row) : null;
}

type CreateAccountData = {
  name: string;
  type: Account["type"];
  context: Account["context"];
  balance?: number;
  currency?: string;
  institution?: string;
  creditCardOpeningDay?: number;
  creditCardDueDay?: number;
  creditCardPaymentDay?: number;
  paymentAccountId?: string | null;
  creditLimit?: number;
  isActive?: boolean;
};

const paymentAccountTypes = new Set<Account["type"]>(["checking", "savings"]);

async function validatePaymentAccountLink(
  userId: string,
  accountType: Account["type"],
  context: Account["context"],
  paymentAccountId: string | null | undefined,
): Promise<void> {
  if (accountType !== "credit_card") {
    if (paymentAccountId) {
      throw new AccountValidationError("Conta de pagamento só pode ser vinculada a cartões de crédito");
    }
    return;
  }

  if (!paymentAccountId) {
    throw new AccountValidationError("Cartão de crédito exige uma conta corrente/poupança para pagamento");
  }

  const paymentAccount = await getAccountById(userId, paymentAccountId);
  if (!paymentAccount) {
    throw new AccountValidationError("Conta de pagamento não encontrada para este usuário");
  }

  if (paymentAccount.context !== context) {
    throw new AccountValidationError("Conta de pagamento deve pertencer ao mesmo contexto do cartão");
  }

  if (!paymentAccountTypes.has(paymentAccount.type)) {
    throw new AccountValidationError("Conta de pagamento deve ser conta corrente ou poupança");
  }
}

export async function createAccount(userId: string, data: CreateAccountData): Promise<Account> {
  await validatePaymentAccountLink(userId, data.type, data.context, data.paymentAccountId);

  const id = createId("acc");
  await db.insert(accounts).values({
    id,
    userId,
    name: data.name,
    type: data.type,
    context: data.context,
    balance: data.balance ?? 0,
    currency: data.currency ?? "BRL",
    institution: data.institution ?? null,
    creditCardOpeningDay: data.creditCardOpeningDay ?? null,
    creditCardDueDay: data.creditCardDueDay ?? null,
    creditCardPaymentDay: data.creditCardPaymentDay ?? null,
    paymentAccountId: data.paymentAccountId ?? null,
    creditLimit: data.creditLimit ?? null,
    isActive: data.isActive ?? true,
  });
  await logDataMutation(userId, "CREATE", "account", id);
  const account = await getAccountById(userId, id);
  if (!account) throw new Error("Created account not found");
  return account;
}

type UpdateAccountData = {
  name?: string;
  type?: Account["type"];
  context?: Account["context"];
  balance?: number;
  currency?: string;
  institution?: string;
  creditCardOpeningDay?: number;
  creditCardDueDay?: number;
  creditCardPaymentDay?: number;
  paymentAccountId?: string | null;
  creditLimit?: number;
  isActive?: boolean;
};

export async function updateAccount(
  userId: string,
  id: string,
  data: UpdateAccountData,
): Promise<Account | null> {
  const existing = await getAccountById(userId, id);
  if (!existing) return null;

  const nextType = data.type ?? existing.type;
  const nextContext = data.context ?? existing.context;
  const nextPaymentAccountId = data.paymentAccountId !== undefined
    ? data.paymentAccountId
    : existing.paymentAccountId;

  await validatePaymentAccountLink(userId, nextType, nextContext, nextPaymentAccountId);

  const updates: Record<string, unknown> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.type !== undefined) updates.type = data.type;
  if (data.context !== undefined) updates.context = data.context;
  if (data.balance !== undefined) updates.balance = data.balance;
  if (data.currency !== undefined) updates.currency = data.currency;
  if (data.institution !== undefined) updates.institution = data.institution;
  if (data.creditCardOpeningDay !== undefined) updates.creditCardOpeningDay = data.creditCardOpeningDay;
  if (data.creditCardDueDay !== undefined) updates.creditCardDueDay = data.creditCardDueDay;
  if (data.creditCardPaymentDay !== undefined) updates.creditCardPaymentDay = data.creditCardPaymentDay;
  if (data.paymentAccountId !== undefined) updates.paymentAccountId = data.paymentAccountId;
  if (data.creditLimit !== undefined) updates.creditLimit = data.creditLimit;
  if (data.isActive !== undefined) updates.isActive = data.isActive;

  if (Object.keys(updates).length > 0) {
    await db.update(accounts)
      .set(updates)
      .where(and(eq(accounts.id, id), eq(accounts.userId, userId)));
    await logDataMutation(userId, "UPDATE", "account", id, { fields: Object.keys(updates) });
  }

  return getAccountById(userId, id);
}

export async function deleteAccount(userId: string, id: string): Promise<boolean> {
  const existing = await getAccountById(userId, id);
  if (!existing) return false;
  await db.delete(accounts).where(and(eq(accounts.id, id), eq(accounts.userId, userId)));
  await logDataMutation(userId, "DELETE", "account", id);
  return true;
}

// Category CRUD

export async function getCategoryById(userId: string, id: string): Promise<Category | null> {
  const [row] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, userId)))
    .limit(1);
  return row ? toCategory(row) : null;
}

type CreateCategoryData = {
  name: string;
  kind: Category["kind"];
  context?: Category["context"];
  parentId?: string;
  color?: string;
  icon?: string;
};

async function validateCategoryParentLink(
  userId: string,
  categoryId: string | null | undefined,
  parentId: string | null | undefined,
): Promise<void> {
  if (!parentId) return;

  if (categoryId && parentId === categoryId) {
    throw new CategoryValidationError("Categoria não pode ser pai dela mesma");
  }

  const parent = await getCategoryById(userId, parentId);
  if (!parent) {
    throw new CategoryValidationError("Categoria pai não encontrada para este usuário");
  }
}

export async function createCategory(userId: string, data: CreateCategoryData): Promise<Category> {
  await validateCategoryParentLink(userId, null, data.parentId);

  const id = createId("cat");
  await db.insert(categories).values({
    id,
    userId,
    name: data.name,
    kind: data.kind,
    context: data.context ?? null,
    parentId: data.parentId ?? null,
    color: data.color ?? null,
    icon: data.icon ?? null,
  });
  await logDataMutation(userId, "CREATE", "category", id);
  const category = await getCategoryById(userId, id);
  if (!category) throw new Error("Created category not found");
  return category;
}

type UpdateCategoryData = {
  name?: string;
  kind?: Category["kind"];
  context?: Category["context"];
  parentId?: string;
  color?: string;
  icon?: string;
};

export async function updateCategory(
  userId: string,
  id: string,
  data: UpdateCategoryData,
): Promise<Category | null> {
  const existing = await getCategoryById(userId, id);
  if (!existing) return null;

  await validateCategoryParentLink(userId, id, data.parentId);

  const updates: Record<string, unknown> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.kind !== undefined) updates.kind = data.kind;
  if (data.context !== undefined) updates.context = data.context;
  if (data.parentId !== undefined) updates.parentId = data.parentId;
  if (data.color !== undefined) updates.color = data.color;
  if (data.icon !== undefined) updates.icon = data.icon;

  if (Object.keys(updates).length > 0) {
    await db.update(categories)
      .set(updates)
      .where(and(eq(categories.id, id), eq(categories.userId, userId)));
    await logDataMutation(userId, "UPDATE", "category", id, { fields: Object.keys(updates) });
  }

  return getCategoryById(userId, id);
}

export async function deleteCategory(userId: string, id: string): Promise<boolean> {
  const existing = await getCategoryById(userId, id);
  if (!existing) return false;
  await db.delete(categories).where(and(eq(categories.id, id), eq(categories.userId, userId)));
  await logDataMutation(userId, "DELETE", "category", id);
  return true;
}

// Tag CRUD

export async function getTagById(userId: string, id: string): Promise<Tag | null> {
  const [row] = await db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), eq(tags.userId, userId)))
    .limit(1);
  return row ? toTag(row) : null;
}

type CreateTagData = {
  name: string;
  color?: string;
};

export async function createTag(userId: string, data: CreateTagData): Promise<Tag> {
  const id = createId("tag");
  await db.insert(tags).values({
    id,
    userId,
    name: data.name,
    color: data.color ?? null,
  });
  await logDataMutation(userId, "CREATE", "tag", id);
  const tag = await getTagById(userId, id);
  if (!tag) throw new Error("Created tag not found");
  return tag;
}

type UpdateTagData = {
  name?: string;
  color?: string;
};

export async function updateTag(
  userId: string,
  id: string,
  data: UpdateTagData,
): Promise<Tag | null> {
  const existing = await getTagById(userId, id);
  if (!existing) return null;

  const updates: Record<string, unknown> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.color !== undefined) updates.color = data.color;

  if (Object.keys(updates).length > 0) {
    await db.update(tags).set(updates).where(and(eq(tags.id, id), eq(tags.userId, userId)));
    await logDataMutation(userId, "UPDATE", "tag", id, { fields: Object.keys(updates) });
  }

  return getTagById(userId, id);
}

export async function deleteTag(userId: string, id: string): Promise<boolean> {
  const existing = await getTagById(userId, id);
  if (!existing) return false;
  await db.delete(tags).where(and(eq(tags.id, id), eq(tags.userId, userId)));
  await logDataMutation(userId, "DELETE", "tag", id);
  return true;
}

// Import batch functions

type CreateImportBatchData = {
  fileName: string;
  source: string;
  rowCount: number;
  statementMetadata?: StatementMetadata;
};

export async function createImportBatch(userId: string, data: CreateImportBatchData): Promise<string> {
  const id = createId("import");
  await db.insert(importBatches).values({
    id,
    userId,
    fileName: data.fileName,
    source: data.source,
    rowCount: data.rowCount,
    statementMetadataJson: data.statementMetadata ? JSON.stringify(data.statementMetadata) : null,
    importedAt: new Date().toISOString(),
  });
  await logDataMutation(userId, "CREATE", "import_batch", id, { source: data.source, rowCount: data.rowCount });
  return id;
}

export async function getAllImportBatches(userId: string) {
  return db.select().from(importBatches).where(eq(importBatches.userId, userId));
}

export async function updateAccountBalance(
  userId: string,
  accountId: string,
  balance: number,
): Promise<Account | null> {
  const account = await getAccountById(userId, accountId);
  if (!account) return null;

  await db
    .update(accounts)
    .set({ balance })
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)));
  await logDataMutation(userId, "UPDATE", "account", accountId, { fields: ["balance"] });

  return getAccountById(userId, accountId);
}

export type ConfirmedNubankStatementPeriod = Pick<
  StatementMetadata,
  "periodStart" | "periodEnd" | "closingBalanceCents"
>;

export type StatementPeriodClassification = {
  balanceUpdateEligibility: StatementBalanceUpdateEligibility;
  balanceWillBeUpdated: boolean;
  warningReason?: string;
  blockReason?: string;
};

export async function getConfirmedNubankStatementPeriods(
  userId: string,
  accountId: string,
): Promise<ConfirmedNubankStatementPeriod[]> {
  const rows = await db
    .select({ statementMetadataJson: importBatches.statementMetadataJson })
    .from(importBatches)
    .leftJoin(transactions, eq(importBatches.id, transactions.importBatchId))
    .where(
      and(
        eq(importBatches.userId, userId),
        inArray(importBatches.source, ["nubank-pdf", "ofx"]),
        eq(transactions.accountId, accountId),
      ),
    );

  const periods = rows.flatMap(({ statementMetadataJson }) => parseStatementMetadata(statementMetadataJson));
  const deduped = new Map(periods.map((period) => [`${period.periodStart}:${period.periodEnd}`, period]));

  return Array.from(deduped.values()).sort((a, b) => a.periodEnd.localeCompare(b.periodEnd));
}

export async function classifyNubankStatementPeriod(input: {
  userId: string;
  accountId: string;
  periodStart: string;
  periodEnd: string;
  today?: string;
}): Promise<StatementPeriodClassification> {
  const periods = await getConfirmedNubankStatementPeriods(input.userId, input.accountId);
  return classifyStatementPeriod({ ...input, confirmedPeriods: periods });
}

export function classifyStatementPeriod(input: {
  periodStart: string;
  periodEnd: string;
  confirmedPeriods: readonly ConfirmedNubankStatementPeriod[];
  today?: string;
}): StatementPeriodClassification {
  const today = input.today ?? new Date().toISOString().slice(0, 10);
  const latestPeriod = input.confirmedPeriods.at(-1);

  if (input.periodStart > today) {
    return blockBalanceUpdate("future", "future_statement");
  }

  if (!latestPeriod) return { balanceUpdateEligibility: "current", balanceWillBeUpdated: true };

  if (input.periodEnd <= latestPeriod.periodEnd) {
    return {
      balanceUpdateEligibility: "older",
      balanceWillBeUpdated: false,
      warningReason: "older_statement",
    };
  }

  if (input.periodStart <= latestPeriod.periodEnd) {
    return blockBalanceUpdate("out_of_order", "out_of_order_statement");
  }

  return { balanceUpdateEligibility: "current", balanceWillBeUpdated: true };
}

function blockBalanceUpdate(
  balanceUpdateEligibility: Exclude<StatementBalanceUpdateEligibility, "current" | "older">,
  blockReason: string,
): StatementPeriodClassification {
  return { balanceUpdateEligibility, balanceWillBeUpdated: false, blockReason };
}

function parseStatementMetadata(statementMetadataJson: string | null): ConfirmedNubankStatementPeriod[] {
  if (!statementMetadataJson) return [];
  try {
    const metadata = JSON.parse(statementMetadataJson) as Partial<StatementMetadata>;
    if (!metadata.periodStart || !metadata.periodEnd || metadata.closingBalanceCents === undefined) return [];

    return [{
      periodStart: metadata.periodStart,
      periodEnd: metadata.periodEnd,
      closingBalanceCents: metadata.closingBalanceCents,
    }];
  } catch {
    return [];
  }
}

export async function getImportedTransactionsBySource(userId: string, source: string): Promise<Transaction[]> {
  const transactions = await getAllTransactions(userId);
  return transactions.filter((transaction) => transaction.importSource === source);
}

export async function getTransactionsByConsumptionPeriod(
  userId: string,
  year: number,
  month: number,
): Promise<Transaction[]> {
  const userTransactions = await getAllTransactions(userId);

  return userTransactions.filter((transaction) => isDateInMonth(transaction.date, year, month));
}

export async function getBudgetImpactByMonth(userId: string, year: number, month: number): Promise<BudgetImpactItem[]> {
  const [userTransactions, userObligations, userCreditCardBills] = await Promise.all([
    getAllTransactions(userId),
    getObligations(userId),
    getCreditCardBills(userId),
  ]);

  return getBudgetImpactItems(
    {
      transactions: userTransactions,
      obligations: userObligations,
      creditCardBills: userCreditCardBills,
    },
    year,
    month,
  );
}

export async function getCashflowByMonth(
  userId: string,
  year: number,
  month: number,
  mode: "realized" | "projected" = "realized",
): Promise<CashflowSummary> {
  const [userTransactions, userObligations, userCreditCardBills] = await Promise.all([
    getAllTransactions(userId),
    getObligations(userId),
    getCreditCardBills(userId),
  ]);
  const input = {
    transactions: userTransactions,
    obligations: userObligations,
    creditCardBills: userCreditCardBills,
  };

  return mode === "projected"
    ? getProjectedCashflow(input, year, month)
    : getRealizedCashflow(input, year, month);
}

// Budget planning functions

export async function getMonthlyBudgetPlan(userId: string, params: BudgetMonthParamsInput): Promise<BudgetPlanResult> {
  const budgetRows = (await db
    .select()
    .from(monthlyBudgets)
    .where(
      and(
        eq(monthlyBudgets.userId, userId),
        eq(monthlyBudgets.context, params.context),
        eq(monthlyBudgets.year, params.year),
        eq(monthlyBudgets.month, params.month),
      ),
    )
  ).map(toMonthlyBudget);
  const contextBudgetRows = (await db
    .select()
    .from(monthlyBudgets)
    .where(
      and(
        eq(monthlyBudgets.userId, userId),
        eq(monthlyBudgets.context, params.context),
      ),
    )
  ).map(toMonthlyBudget);
  const header = budgetRows.find((budget) => !budget.categoryId) ?? null;
  const categoryBudgets = budgetRows.filter((budget) => Boolean(budget.categoryId));
  const contextCategoryBudgets = contextBudgetRows.filter((budget) => Boolean(budget.categoryId));
  const savingsGoalsForContext = await getAllSavingsGoals(userId, params.context);
  const savingsContributions = await getSavingsGoalContributions(userId, params);
  const [allTransactions, creditCardBillsForBudget] = await Promise.all([
    getAllTransactions(userId),
    getCreditCardBills(userId),
  ]);
  const contextObligations = await getObligations(userId, { context: params.context });
  const realMonthObligations = contextObligations
    .filter((obligation) => obligation.status !== "canceled")
    .filter((obligation) => !obligation.creditCardBillId)
    .filter((obligation) => isDateInMonth(obligation.dueDate, params.year, params.month))
    .map(toBudgetMonthObligation);
  const projectedMonthObligations = omitMaterializedProjections(
    realMonthObligations,
    projectObligationsForMonth(
      contextObligations.filter((obligation) => !obligation.creditCardBillId),
      params.year,
      params.month,
    ),
  );
  const monthObligations = splitBudgetMonthObligations([
    ...realMonthObligations,
    ...projectedMonthObligations,
  ]);
  const budgetTransactionIds = new Set(
    getBudgetImpactItems({ transactions: allTransactions, creditCardBills: creditCardBillsForBudget }, params.year, params.month)
      .filter((item) => item.source === "transaction" && item.context === params.context)
      .map((item) => item.id),
  );
  const monthTransactions = allTransactions.filter((transaction) => budgetTransactionIds.has(transaction.id));

  return {
    header,
    categoryBudgets,
    incomeSources: await getBudgetPlanIncomeSources(userId, params.context, contextCategoryBudgets, params.year, params.month, monthTransactions),
    categories: await getBudgetPlanCategories(userId, params.context, categoryBudgets, monthTransactions, monthObligations.obligations),
    savingsContributions,
    savingsGoals: savingsGoalsForContext,
    obligations: monthObligations.obligations,
    receivableObligations: monthObligations.receivableObligations,
  };
}

export async function upsertTotalBudget(userId: string, data: TotalBudgetInput): Promise<MonthlyBudget> {
  const [existing] = await db
    .select()
    .from(monthlyBudgets)
    .where(
      and(
        eq(monthlyBudgets.userId, userId),
        eq(monthlyBudgets.context, data.context),
        eq(monthlyBudgets.year, data.year),
        eq(monthlyBudgets.month, data.month),
        isNull(monthlyBudgets.categoryId),
      ),
    )
    .limit(1);
  const updatedAt = nowIso();

  if (existing) {
    await db.update(monthlyBudgets)
      .set({ totalBudgetAmount: data.totalBudgetAmount, updatedAt })
      .where(and(eq(monthlyBudgets.id, existing.id), eq(monthlyBudgets.userId, userId)));
    await logDataMutation(userId, "UPDATE", "monthly_budget", existing.id, { scope: "header" });
    const budget = await getMonthlyBudgetById(userId, existing.id);
    if (!budget) throw new Error("Updated monthly budget not found");
    return budget;
  }

  const id = createId("budget");
  await db.insert(monthlyBudgets)
    .values({
      id,
      userId,
      context: data.context,
      year: data.year,
      month: data.month,
      totalBudgetAmount: data.totalBudgetAmount,
      categoryId: null,
      plannedAmount: 0,
      createdAt: updatedAt,
      updatedAt,
    });
  await logDataMutation(userId, "CREATE", "monthly_budget", id, { scope: "header" });
  const budget = await getMonthlyBudgetById(userId, id);
  if (!budget) throw new Error("Created monthly budget not found");
  return budget;
}

export async function upsertCategoryBudget(userId: string, data: CategoryBudgetInput): Promise<MonthlyBudget> {
  if (!(await getCategoryById(userId, data.categoryId))) {
    throw new FinancialOwnershipError("Categoria não encontrada");
  }

  const existing = await findCategoryBudget(userId, data.context, data.year, data.month, data.categoryId);
  const updatedAt = nowIso();

  if (existing) {
    const recurrencePatch = data.recurrence === undefined
      ? {}
      : { recurrenceJson: toRecurrenceJson(data.recurrence) };

    await db.update(monthlyBudgets)
      .set({ plannedAmount: data.plannedAmount, ...recurrencePatch, updatedAt })
      .where(and(eq(monthlyBudgets.id, existing.id), eq(monthlyBudgets.userId, userId)));
    await logDataMutation(userId, "UPDATE", "monthly_budget", existing.id, { scope: "category" });
    const budget = await getMonthlyBudgetById(userId, existing.id);
    if (!budget) throw new Error("Updated category budget not found");
    await ensureHeaderBudget(userId, data.context, data.year, data.month);
    return budget;
  }

  const id = createId("budget");
  await db.insert(monthlyBudgets)
    .values({
      id,
      userId,
      context: data.context,
      year: data.year,
      month: data.month,
      totalBudgetAmount: 0,
      categoryId: data.categoryId,
      plannedAmount: data.plannedAmount,
      recurrenceJson: toRecurrenceJson(data.recurrence),
      createdAt: updatedAt,
      updatedAt,
    });
  await logDataMutation(userId, "CREATE", "monthly_budget", id, { scope: "category" });
  const budget = await getMonthlyBudgetById(userId, id);
  if (!budget) throw new Error("Created category budget not found");
  await ensureHeaderBudget(userId, data.context, data.year, data.month);
  return budget;
}

export async function copyPreviousMonthBudget(
  userId: string,
  context: FinanceContext,
  targetYear: number,
  targetMonth: number,
): Promise<CopyMonthResult> {
  const previous = getPreviousMonth(targetYear, targetMonth);
  const sourceBudgets = await getMonthBudgets(userId, context, previous.year, previous.month);
  const sourceContributions = await getSavingsGoalContributions(userId, { context, year: previous.year, month: previous.month });
  let copied = 0;
  let skipped = 0;

  for (const budget of sourceBudgets) {
    const exists = budget.categoryId
      ? await findCategoryBudget(userId, context, targetYear, targetMonth, budget.categoryId)
      : await findBudgetHeader(userId, context, targetYear, targetMonth);
    if (exists) {
      skipped += 1;
      continue;
    }
    if (budget.categoryId) {
      await upsertCategoryBudget(userId, { context, year: targetYear, month: targetMonth, categoryId: budget.categoryId, plannedAmount: budget.plannedAmount });
    } else {
      await upsertTotalBudget(userId, { context, year: targetYear, month: targetMonth, totalBudgetAmount: budget.totalBudgetAmount });
    }
    copied += 1;
  }

  for (const contribution of sourceContributions) {
    if (await findSavingsGoalContribution(userId, contribution.goalId, targetYear, targetMonth)) {
      skipped += 1;
      continue;
    }
    await upsertSavingsGoalContribution(userId, {
      context,
      year: targetYear,
      month: targetMonth,
      goalId: contribution.goalId,
      plannedAmount: contribution.plannedAmount,
      actualAmount: contribution.actualAmount,
    });
    copied += 1;
  }

  return { copied, skipped };
}

export async function getAllSavingsGoals(userId: string, context?: FinanceContext): Promise<SavingsGoal[]> {
  const query = db.select().from(savingsGoals);
  const rows = context
    ? await query.where(and(eq(savingsGoals.userId, userId), eq(savingsGoals.context, context)))
    : await query.where(eq(savingsGoals.userId, userId));
  return rows.map(toSavingsGoal);
}

export async function getSavingsGoalById(userId: string, id: string): Promise<SavingsGoal | null> {
  const [row] = await db
    .select()
    .from(savingsGoals)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)))
    .limit(1);
  return row ? toSavingsGoal(row) : null;
}

export async function createSavingsGoal(userId: string, data: SavingsGoalInput): Promise<SavingsGoal> {
  if (data.linkedAccountId && !(await getAccountById(userId, data.linkedAccountId))) {
    throw new FinancialOwnershipError("Conta vinculada não encontrada");
  }

  const id = createId("goal");
  const createdAt = nowIso();
  await db.insert(savingsGoals)
    .values({
      id,
      userId,
      context: data.context,
      name: data.name,
      targetAmount: data.targetAmount,
      currentSavedAmount: data.currentSavedAmount,
      dueDate: data.dueDate ?? null,
      linkedAccountId: data.linkedAccountId ?? null,
      status: data.status,
      createdAt,
      updatedAt: createdAt,
    });
  await logDataMutation(userId, "CREATE", "savings_goal", id);
  const goal = await getSavingsGoalById(userId, id);
  if (!goal) throw new Error("Created savings goal not found");
  return goal;
}

export async function updateSavingsGoal(
  userId: string,
  id: string,
  data: UpdateSavingsGoalInput,
): Promise<SavingsGoal | null> {
  const existing = await getSavingsGoalById(userId, id);
  if (!existing) return null;

  if (data.linkedAccountId && !(await getAccountById(userId, data.linkedAccountId))) {
    throw new FinancialOwnershipError("Conta vinculada não encontrada");
  }

  const updates: Record<string, unknown> = { updatedAt: nowIso() };
  if (data.context !== undefined) updates.context = data.context;
  if (data.name !== undefined) updates.name = data.name;
  if (data.targetAmount !== undefined) updates.targetAmount = data.targetAmount;
  if (data.currentSavedAmount !== undefined) updates.currentSavedAmount = data.currentSavedAmount;
  if (data.dueDate !== undefined) updates.dueDate = data.dueDate;
  if (data.linkedAccountId !== undefined) updates.linkedAccountId = data.linkedAccountId;
  if (data.status !== undefined) updates.status = data.status;

  await db.update(savingsGoals)
    .set(updates)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)));
  await logDataMutation(userId, "UPDATE", "savings_goal", id, { fields: Object.keys(updates) });
  return getSavingsGoalById(userId, id);
}

export async function deleteSavingsGoal(userId: string, id: string): Promise<boolean> {
  const existing = await getSavingsGoalById(userId, id);
  if (!existing) return false;
  await db.delete(savingsGoals).where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)));
  await logDataMutation(userId, "DELETE", "savings_goal", id);
  return true;
}

export async function upsertSavingsGoalContribution(
  userId: string,
  data: SavingsGoalContributionInput,
): Promise<SavingsGoalContribution> {
  const goal = await getSavingsGoalById(userId, data.goalId);
  if (!goal) throw new Error("Savings goal not found for user");

  const existing = await findSavingsGoalContribution(userId, data.goalId, data.year, data.month);
  const updatedAt = nowIso();

  if (existing) {
    await db.update(savingsGoalContributions)
      .set({ plannedAmount: data.plannedAmount, actualAmount: data.actualAmount ?? null, context: data.context, updatedAt })
      .where(eq(savingsGoalContributions.id, existing.id));
    await logDataMutation(userId, "UPDATE", "savings_goal_contribution", existing.id);
    const contribution = await getSavingsGoalContributionById(userId, existing.id);
    if (!contribution) throw new Error("Updated savings goal contribution not found");
    return contribution;
  }

  const id = createId("contrib");
  await db.insert(savingsGoalContributions)
    .values({
      id,
      goalId: data.goalId,
      context: data.context,
      year: data.year,
      month: data.month,
      plannedAmount: data.plannedAmount,
      actualAmount: data.actualAmount ?? null,
      createdAt: updatedAt,
      updatedAt,
    });
  await logDataMutation(userId, "CREATE", "savings_goal_contribution", id);
  const contribution = await getSavingsGoalContributionById(userId, id);
  if (!contribution) throw new Error("Created savings goal contribution not found");
  return contribution;
}

async function getMonthlyBudgetById(userId: string, id: string): Promise<MonthlyBudget | null> {
  const [row] = await db
    .select()
    .from(monthlyBudgets)
    .where(and(eq(monthlyBudgets.id, id), eq(monthlyBudgets.userId, userId)))
    .limit(1);
  return row ? toMonthlyBudget(row) : null;
}

async function getMonthBudgets(userId: string, context: FinanceContext, year: number, month: number): Promise<MonthlyBudget[]> {
  const rows = await db
    .select()
    .from(monthlyBudgets)
    .where(and(eq(monthlyBudgets.userId, userId), eq(monthlyBudgets.context, context), eq(monthlyBudgets.year, year), eq(monthlyBudgets.month, month)));
  return rows.map(toMonthlyBudget);
}

async function findBudgetHeader(userId: string, context: FinanceContext, year: number, month: number): Promise<MonthlyBudget | null> {
  const [row] = await db
    .select()
    .from(monthlyBudgets)
    .where(and(eq(monthlyBudgets.userId, userId), eq(monthlyBudgets.context, context), eq(monthlyBudgets.year, year), eq(monthlyBudgets.month, month), isNull(monthlyBudgets.categoryId)))
    .limit(1);
  return row ? toMonthlyBudget(row) : null;
}

async function findCategoryBudget(
  userId: string,
  context: FinanceContext,
  year: number,
  month: number,
  categoryId: string,
): Promise<MonthlyBudget | null> {
  const [row] = await db
    .select()
    .from(monthlyBudgets)
    .where(
      and(
        eq(monthlyBudgets.userId, userId),
        eq(monthlyBudgets.context, context),
        eq(monthlyBudgets.year, year),
        eq(monthlyBudgets.month, month),
        eq(monthlyBudgets.categoryId, categoryId),
      ),
    )
    .limit(1);
  return row ? toMonthlyBudget(row) : null;
}

async function ensureHeaderBudget(
  userId: string,
  context: string,
  year: number,
  month: number,
): Promise<MonthlyBudget | null> {
  const allBudgets = await getMonthBudgets(userId, context as FinanceContext, year, month);
  const totalFromCategories = allBudgets
    .filter((b) => Boolean(b.categoryId))
    .reduce((sum, b) => sum + b.plannedAmount, 0);

  if (totalFromCategories === 0) return null;

  const existing = await findBudgetHeader(userId, context as FinanceContext, year, month);

  if (existing) {
    await db
      .update(monthlyBudgets)
      .set({ totalBudgetAmount: totalFromCategories, updatedAt: nowIso() })
      .where(and(eq(monthlyBudgets.id, existing.id), eq(monthlyBudgets.userId, userId)));
    const updated = await getMonthlyBudgetById(userId, existing.id);
    return updated ?? existing;
  }

  return upsertTotalBudget(userId, {
    context: context as FinanceContext,
    year,
    month,
    totalBudgetAmount: totalFromCategories,
  });
}

async function ensureCategoryBudgetForMonth(
  userId: string,
  context: string,
  year: number,
  month: number,
  categoryId: string,
  amount: number,
): Promise<void> {
  const existing = await findCategoryBudget(
    userId,
    context as FinanceContext,
    year,
    month,
    categoryId,
  );

  if (existing) {
    await db
      .update(monthlyBudgets)
      .set({
        plannedAmount: existing.plannedAmount + amount,
        updatedAt: nowIso(),
      })
      .where(and(eq(monthlyBudgets.id, existing.id), eq(monthlyBudgets.userId, userId)));
  } else {
    const id = createId("budget");
    const timestamp = nowIso();
    await db.insert(monthlyBudgets).values({
      id,
      userId,
      context: context as FinanceContext,
      year,
      month,
      totalBudgetAmount: 0,
      categoryId,
      plannedAmount: amount,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  await ensureHeaderBudget(userId, context, year, month);
}

async function getSavingsGoalContributions(userId: string, params: BudgetMonthParamsInput): Promise<SavingsGoalContribution[]> {
  const goalIds = new Set(
    (await db
      .select({ id: savingsGoals.id })
      .from(savingsGoals)
      .where(and(eq(savingsGoals.userId, userId), eq(savingsGoals.context, params.context)))
    )
      .map((goal) => goal.id),
  );

  const rows = await db
    .select()
    .from(savingsGoalContributions)
    .where(
      and(
        eq(savingsGoalContributions.context, params.context),
        eq(savingsGoalContributions.year, params.year),
        eq(savingsGoalContributions.month, params.month),
      ),
    )
  return rows.filter((row) => goalIds.has(row.goalId)).map(toSavingsGoalContribution);
}

async function getSavingsGoalContributionById(userId: string, id: string): Promise<SavingsGoalContribution | null> {
  const [row] = await db.select().from(savingsGoalContributions).where(eq(savingsGoalContributions.id, id)).limit(1);
  if (!row || !(await getSavingsGoalById(userId, row.goalId))) return null;
  return row ? toSavingsGoalContribution(row) : null;
}

async function findSavingsGoalContribution(userId: string, goalId: string, year: number, month: number): Promise<SavingsGoalContribution | null> {
  if (!(await getSavingsGoalById(userId, goalId))) return null;

  const [row] = await db
    .select()
    .from(savingsGoalContributions)
    .where(
      and(
        eq(savingsGoalContributions.goalId, goalId),
        eq(savingsGoalContributions.year, year),
        eq(savingsGoalContributions.month, month),
      ),
    )
    .limit(1);
  return row ? toSavingsGoalContribution(row) : null;
}

async function getBudgetPlanCategories(
  userId: string,
  context: FinanceContext,
  budgets: readonly MonthlyBudget[],
  monthTransactions: readonly Transaction[],
  monthObligations: readonly BudgetMonthObligation[],
) {
  const categories = await getAllCategories(userId);
  return categories
    .filter((category) => category.kind === "expense")
    .filter((category) => !category.context || category.context === context)
    .map((category) => {
      const budget = budgets.find((item) => item.categoryId === category.id) ?? null;
      const spentAmount = monthTransactions
        .filter((transaction) => transaction.type === "expense")
        .filter((transaction) => isTransactionForCategory(transaction, category))
        .reduce((total, transaction) => total + transaction.amount, 0);
      const committedAmount = getCommittedAmountForCategory(monthObligations, category);
      const projectedAmount = getProjectedAmountForCategory(monthObligations, category);

      return {
        category,
        budget,
        spentAmount,
        committedAmount,
        projectedAmount,
        realisticRemainingAmount: (budget?.plannedAmount ?? 0) - spentAmount - committedAmount,
      };
    });
}

async function getBudgetPlanIncomeSources(
  userId: string,
  context: FinanceContext,
  budgets: readonly MonthlyBudget[],
  year: number,
  month: number,
  monthTransactions: readonly Transaction[],
) {
  const categories = await getAllCategories(userId);
  return categories
    .filter((category) => category.kind === "income")
    .filter((category) => !category.context || category.context === context)
    .map((category) => ({
      category,
      budget: getProjectedIncomeBudgetForMonth(budgets, category.id, year, month),
      receivedAmount: monthTransactions
        .filter((transaction) => transaction.type === "income")
        .filter((transaction) => isTransactionForCategory(transaction, category))
        .reduce((total, transaction) => total + transaction.amount, 0),
    }));
}

function isTransactionForCategory(transaction: Transaction, category: Category) {
  if (transaction.categoryId) return transaction.categoryId === category.id;

  return normalizeCategoryName(transaction.category) === normalizeCategoryName(category.name);
}

function normalizeCategoryName(value: string) {
  return value.trim().toLocaleLowerCase("pt-BR");
}
