import { closeDatabaseConnection, db } from "./client.ts";
import {
  accounts,
  categories,
  creditCardBills,
  obligations,
  tags,
  transactionTags,
  transactions,
  users,
} from "./schema.ts";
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
  await db.delete(obligations);
  await db.delete(creditCardBills);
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
      creditCardBillId: null,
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

  const billJuly = "bill-july-seed";
  const billAugust = "bill-august-seed";
  const today = new Date().toISOString();

  await db.insert(creditCardBills).values({
    id: billJuly,
    userId: SEED_USER_ID,
    accountId: "acc-business-card",
    referenceYear: 2026,
    referenceMonth: 6,
    openingDate: "2026-06-21",
    closingDate: "2026-07-20",
    dueDate: "2026-07-28",
    expectedPaymentDate: "2026-07-28",
    paidAt: "2026-07-28",
    status: "paid",
    totalAmount: 30000,
    paymentTransactionId: null,
    createdAt: today,
    updatedAt: today,
  });

  await db.insert(creditCardBills).values({
    id: billAugust,
    userId: SEED_USER_ID,
    accountId: "acc-business-card",
    referenceYear: 2026,
    referenceMonth: 7,
    openingDate: "2026-07-21",
    closingDate: "2026-08-20",
    dueDate: "2026-08-28",
    expectedPaymentDate: "2026-08-28",
    paidAt: null,
    status: "open",
    totalAmount: 15000,
    paymentTransactionId: null,
    createdAt: today,
    updatedAt: today,
  });

  const mockCardTransactions = [
    { id: "txn-card-seed-1", title: "Supermercado", amount: 18000, date: "2026-06-23", billId: billJuly },
    { id: "txn-card-seed-2", title: "Restaurante", amount: 12000, date: "2026-06-28", billId: billJuly },
    { id: "txn-card-seed-3", title: "Combustível", amount: 15000, date: "2026-07-25", billId: billAugust },
  ];

  for (const cardTxn of mockCardTransactions) {
    await db.insert(transactions).values({
      id: cardTxn.id,
      userId: SEED_USER_ID,
      title: cardTxn.title,
      category: "Alimentação",
      amount: cardTxn.amount,
      type: "expense",
      date: cardTxn.date,
      context: "personal",
      accountId: "acc-business-card",
      creditCardBillId: cardTxn.billId,
      recurrenceJson: null,
      installmentJson: null,
      reimbursementJson: null,
    });
  }

  const mockObligations = [
    {
      id: "obl-boleto-seed",
      type: "payable" as const,
      status: "pending" as const,
      amount: 5000,
      dueDate: "2026-08-05",
      paidAt: null,
      transactionId: "txn-card-seed-1",
    },
    {
      id: "obl-receivable-seed",
      type: "receivable" as const,
      status: "pending" as const,
      amount: 20000,
      dueDate: "2026-08-10",
      paidAt: null,
      transactionId: null,
    },
    {
      id: "obl-paid-seed",
      type: "payable" as const,
      status: "paid" as const,
      amount: 8000,
      dueDate: "2026-06-10",
      paidAt: "2026-06-10",
      transactionId: null,
    },
  ];

  for (const obl of mockObligations) {
    await db.insert(obligations).values({
      id: obl.id,
      userId: SEED_USER_ID,
      transactionId: obl.transactionId,
      creditCardBillId: null,
      type: obl.type,
      status: obl.status,
      amount: obl.amount,
      dueDate: obl.dueDate,
      paidAt: obl.paidAt,
      createdAt: today,
      updatedAt: today,
    });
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
