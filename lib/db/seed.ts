import { closeDatabaseConnection, db } from "./client.ts";
import { accounts, categories, tags, transactions, transactionTags, users } from "./schema.ts";
import {
  accounts as mockAccounts,
  categories as mockCategories,
  tags as mockTags,
  recentTransactions as mockTransactions,
} from "../../data/mock-finance.ts";

const SEED_USER_ID = "user-admin-local";

export async function seed(): Promise<void> {
  await db.delete(transactionTags);
  await db.delete(transactions);
  await db.delete(tags);
  await db.delete(categories);
  await db.delete(accounts);
  await db.delete(users);

  await db.insert(users).values({
    id: SEED_USER_ID,
    email: "admin@local",
    passwordHash: "seed-placeholder-hash",
    name: "Administrador local",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  for (const account of mockAccounts) {
    await db.insert(accounts).values({
      id: account.id,
      userId: SEED_USER_ID,
      name: account.name,
      type: account.type,
      context: account.context,
      balance: account.balance,
      currency: account.currency,
      institution: account.institution ?? null,
      isActive: account.isActive ?? true,
    });
  }

  for (const category of mockCategories) {
    await db.insert(categories).values({
      id: category.id,
      userId: SEED_USER_ID,
      name: category.name,
      kind: category.kind,
      context: category.context ?? null,
      parentId: category.parentId ?? null,
      color: category.color ?? null,
      icon: category.icon ?? null,
    });
  }

  for (const tag of mockTags) {
    await db.insert(tags).values({
      id: tag.id,
      userId: SEED_USER_ID,
      name: tag.name,
      color: tag.color ?? null,
    });
  }

  for (const txn of mockTransactions) {
    await db.insert(transactions).values({
      id: txn.id,
      userId: SEED_USER_ID,
      title: txn.title,
      category: txn.category,
      categoryId: txn.categoryId ?? null,
      amount: txn.amount,
      type: txn.type,
      date: txn.date,
      context: txn.context ?? null,
      accountId: txn.accountId ?? null,
      recurrenceJson: txn.recurrence ? JSON.stringify(txn.recurrence) : null,
      installmentJson: txn.installment ? JSON.stringify(txn.installment) : null,
      reimbursementJson: txn.reimbursement ? JSON.stringify(txn.reimbursement) : null,
    });

    if (txn.tagIds) {
      for (const tagId of txn.tagIds) {
        await db.insert(transactionTags).values({
          transactionId: txn.id,
          tagId,
        });
      }
    }
  }
}

try {
  await seed();
} catch (error) {
  console.error("Database seed failed.", error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
