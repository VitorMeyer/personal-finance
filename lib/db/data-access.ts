import { logAuditEvent } from "../audit.ts";
import { db } from "./client.ts";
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
import {
  toAccount,
  toCategory,
  toTag,
  toTransaction,
  toMonthlyBudget,
  toSavingsGoal,
  toSavingsGoalContribution,
} from "./converters.ts";
import type { Account, Category, FinanceContext, MonthlyBudget, SavingsGoal, SavingsGoalContribution, Tag, Transaction } from "@/types/finance";
import type {
  BudgetMonthParamsInput,
  CategoryBudgetInput,
  SavingsGoalContributionInput,
  SavingsGoalInput,
  TotalBudgetInput,
  UpdateSavingsGoalInput,
} from "@/lib/validations/budget";
import type { BudgetPlanResult, CopyMonthResult } from "@/lib/budgets/types";
import { and, eq, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";

const createId = (prefix: string) => `${prefix}-${randomUUID()}`;

const nowIso = () => new Date().toISOString();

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

export async function getAllTags(userId: string): Promise<Tag[]> {
  const rows = await db.select().from(tags).where(eq(tags.userId, userId));
  return rows.map(toTag);
}

export async function getAllTransactions(userId: string): Promise<Transaction[]> {
  const rows = await db.select().from(transactions).where(eq(transactions.userId, userId));
  return Promise.all(rows.map(async (row) => {
    const tagRows = await db
      .select()
      .from(transactionTags)
      .where(eq(transactionTags.transactionId, row.id));
    return toTransaction(row, tagRows.map((t) => t.tagId));
  }));
}

export async function getTransactionById(userId: string, id: string): Promise<Transaction | null> {
  const [row] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);
  if (!row) return null;
  const tagRows = await db
    .select()
    .from(transactionTags)
    .where(eq(transactionTags.transactionId, row.id));
  return toTransaction(row, tagRows.map((t) => t.tagId));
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
  tagIds?: string[];
  importBatchId?: string;
  importSource?: string;
  recurrenceJson?: string;
  installmentJson?: string;
  reimbursementJson?: string;
};

export async function createTransaction(userId: string, data: CreateTransactionData): Promise<Transaction> {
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

  return getTransactionById(userId, id);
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
  isActive?: boolean;
};

export async function createAccount(userId: string, data: CreateAccountData): Promise<Account> {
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
  isActive?: boolean;
};

export async function updateAccount(
  userId: string,
  id: string,
  data: UpdateAccountData,
): Promise<Account | null> {
  const existing = await getAccountById(userId, id);
  if (!existing) return null;

  const updates: Record<string, unknown> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.type !== undefined) updates.type = data.type;
  if (data.context !== undefined) updates.context = data.context;
  if (data.balance !== undefined) updates.balance = data.balance;
  if (data.currency !== undefined) updates.currency = data.currency;
  if (data.institution !== undefined) updates.institution = data.institution;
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

export async function createCategory(userId: string, data: CreateCategoryData): Promise<Category> {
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
};

export async function createImportBatch(userId: string, data: CreateImportBatchData): Promise<string> {
  const id = createId("import");
  await db.insert(importBatches).values({
    id,
    userId,
    fileName: data.fileName,
    source: data.source,
    rowCount: data.rowCount,
    importedAt: new Date().toISOString(),
  });
  await logDataMutation(userId, "CREATE", "import_batch", id, { source: data.source, rowCount: data.rowCount });
  return id;
}

export async function getAllImportBatches(userId: string) {
  return db.select().from(importBatches).where(eq(importBatches.userId, userId));
}

export async function getImportedTransactionsBySource(userId: string, source: string): Promise<Transaction[]> {
  const transactions = await getAllTransactions(userId);
  return transactions.filter((transaction) => transaction.importSource === source);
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
  const header = budgetRows.find((budget) => !budget.categoryId) ?? null;
  const categoryBudgets = budgetRows.filter((budget) => Boolean(budget.categoryId));
  const savingsGoalsForContext = await getAllSavingsGoals(userId, params.context);
  const savingsContributions = await getSavingsGoalContributions(userId, params);
  const allTransactions = await getAllTransactions(userId);
  const monthTransactions = allTransactions.filter(
    (transaction) => transaction.context === params.context && isTransactionInMonth(transaction, params.year, params.month),
  );

  return {
    header,
    categoryBudgets,
    incomeSources: await getBudgetPlanIncomeSources(userId, params.context, categoryBudgets, monthTransactions),
    categories: await getBudgetPlanCategories(userId, params.context, categoryBudgets, monthTransactions),
    savingsContributions,
    savingsGoals: savingsGoalsForContext,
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
  const existing = await findCategoryBudget(userId, data.context, data.year, data.month, data.categoryId);
  const updatedAt = nowIso();

  if (existing) {
    await db.update(monthlyBudgets)
      .set({ plannedAmount: data.plannedAmount, updatedAt })
      .where(and(eq(monthlyBudgets.id, existing.id), eq(monthlyBudgets.userId, userId)));
    await logDataMutation(userId, "UPDATE", "monthly_budget", existing.id, { scope: "category" });
    const budget = await getMonthlyBudgetById(userId, existing.id);
    if (!budget) throw new Error("Updated category budget not found");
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
      createdAt: updatedAt,
      updatedAt,
    });
  await logDataMutation(userId, "CREATE", "monthly_budget", id, { scope: "category" });
  const budget = await getMonthlyBudgetById(userId, id);
  if (!budget) throw new Error("Created category budget not found");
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
) {
  const categories = await getAllCategories(userId);
  return categories
    .filter((category) => category.kind === "expense")
    .filter((category) => !category.context || category.context === context)
    .map((category) => ({
      category,
      budget: budgets.find((budget) => budget.categoryId === category.id) ?? null,
      spentAmount: monthTransactions
        .filter((transaction) => transaction.type === "expense")
        .filter((transaction) => isTransactionForCategory(transaction, category))
        .reduce((total, transaction) => total + transaction.amount, 0),
    }));
}

async function getBudgetPlanIncomeSources(
  userId: string,
  context: FinanceContext,
  budgets: readonly MonthlyBudget[],
  monthTransactions: readonly Transaction[],
) {
  const categories = await getAllCategories(userId);
  return categories
    .filter((category) => category.kind === "income")
    .filter((category) => !category.context || category.context === context)
    .map((category) => ({
      category,
      budget: budgets.find((budget) => budget.categoryId === category.id) ?? null,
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

function isTransactionInMonth(transaction: Transaction, year: number, month: number) {
  const date = new Date(`${transaction.date}T00:00:00.000Z`);
  return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month;
}
