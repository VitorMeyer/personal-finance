import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { NextRequest } from "next/server.js";
import { and, eq, inArray } from "drizzle-orm";

import { setupAuthTestEnv } from "../auth/test-utils.ts";
import { db } from "../db/client.ts";
import { accounts, categories, creditCardBills, importBatches, installmentPlans, transactions, users } from "../db/schema.ts";
import { ensureUncategorizedCategory, getAccountById, getAllCategories, getAllTags, getCashflowByMonth } from "../db/data-access.ts";
import { getBillReference } from "../finance/credit-card-bills.ts";
import { confirmImport } from "./confirm-service.ts";
import { parseCsv } from "./csv-parser.ts";
import { extractPdfTextWithGetDocument } from "./pdf-extractor.ts";
import { enrichRows } from "./normalizer.ts";
import { mapNubankCsv, parseNubankStatementPdf } from "./sources/index.ts";
import { parseRequestSchema } from "../validations/import.ts";
import type { EnrichedRow, StatementMetadata } from "@/types/import";

const { cleanup, ready } = setupAuthTestEnv("import-regression");
test.after(cleanup);

const jsonRequest = (url: string, body: unknown, cookie?: string) =>
  new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

const snapshotText = () =>
  readFileSync(path.join(process.cwd(), "lib/import/sources/nubank-pdf-snapshot.txt"), "utf-8");

const makeDataUrl = (buffer: Buffer) => `data:application/pdf;base64,${buffer.toString("base64")}`;

type PdfGetDocument = Parameters<typeof extractPdfTextWithGetDocument>[1];

async function createStatementFixture(suffix: string, balance = 1_000_00) {
  const userId = `user-pdf-${suffix}`;
  const accountId = `acc-pdf-${suffix}`;

  await db.insert(users).values({
    id: userId,
    email: `${suffix}@pdf.test`,
    passwordHash: "hash",
    name: "PDF User",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  await db.insert(accounts).values({
    id: accountId,
    userId,
    name: "Conta Nubank PDF",
    type: "checking",
    context: "personal",
    balance,
    currency: "BRL",
    institution: "Nubank",
    isActive: true,
  });
  await db.insert(categories).values({
    id: `cat-pdf-${suffix}`,
    userId,
    name: "Não classificado",
    kind: "expense",
    context: null,
  });

  const statement = parseNubankStatementPdf({ text: snapshotText() });
  const rows = enrichRows(
    statement.rows,
    await getAllCategories(userId),
    await getAllTags(userId),
    [],
    "personal",
    { defaultAccountId: accountId },
  );

  return { userId, accountId, rows, metadata: statement.metadata };
}

async function confirmPdfStatement(input: {
  userId: string;
  rows: EnrichedRow[];
  metadata: StatementMetadata;
  updateAccountBalance?: boolean;
}) {
  return confirmImport({
    userId: input.userId,
    documentType: "statement",
    source: "nubank-pdf",
    fileName: "NU_122603331_01MAI2026_31MAI2026.pdf",
    rows: input.rows,
    statementMetadata: input.metadata,
    updateAccountBalance: input.updateAccountBalance ?? true,
  });
}

test("Nubank invoice parse-confirm-dashboard regression keeps payments out of income", async () => {
  await ready;

  const register = await import("../../app/api/auth/register/route.ts");

  const registerResponse = await register.POST(
    jsonRequest("http://localhost/api/auth/register", {
      email: "nubank-import-regression@example.com",
      password: "senha-segura-123",
      name: "Nubank Import Regression",
    }),
  );
  const user = (await registerResponse.json()).data.user as { id: string };

  await db.insert(accounts).values({
    id: "acc-nubank-checking",
    userId: user.id,
    name: "Conta Nubank",
    type: "checking",
    context: "personal",
    balance: 0,
    currency: "BRL",
    institution: "Nubank",
    isActive: true,
  });
  await db.insert(accounts).values({
    id: "acc-nubank-card",
    userId: user.id,
    name: "Cartão Nubank",
    type: "credit_card",
    context: "personal",
    balance: 0,
    currency: "BRL",
    institution: "Nubank",
    creditCardOpeningDay: 21,
    creditCardDueDay: 28,
    creditCardPaymentDay: 28,
    paymentAccountId: "acc-nubank-checking",
    creditLimit: 1000000,
    isActive: true,
  });
  await db.insert(categories).values([
    { id: "cat-compras", userId: user.id, name: "Compras", kind: "expense", context: "personal" },
    { id: "cat-mobilidade", userId: user.id, name: "Mobilidade", kind: "expense", context: "personal" },
    { id: "cat-alimentacao", userId: user.id, name: "Alimentação", kind: "expense", context: "personal" },
    { id: "cat-nao-classificado", userId: user.id, name: "Não classificado", kind: "expense", context: null },
  ]);

  const content = readFileSync(path.join(process.cwd(), "arquivosExemplo/Nubank_2026-06-28.csv"), "utf-8");
  const parsedRows = mapNubankCsv(parseCsv(content));
  const cardAccount = {
    id: "acc-nubank-card",
    creditCardOpeningDay: 21,
    creditCardDueDay: 28,
    creditCardPaymentDay: 28,
  };
  const billReference = getBillReference(parsedRows[0].date, cardAccount);
  await ensureUncategorizedCategory(user.id);
  const enrichedRows = enrichRows(
    parsedRows,
    await getAllCategories(user.id),
    await getAllTags(user.id),
    [],
    "personal",
    {
      defaultAccountId: "acc-nubank-card",
      invoiceMeta: { creditCardAccountId: "acc-nubank-card", billReference },
    },
  );

  assert.ok(enrichedRows.some((row) => row.rowKind === "invoice_payment"));
  assert.ok(enrichedRows.some((row) => row.rowKind === "invoice_installment"));
  assert.ok(enrichedRows.every((row) => row.accountId === "acc-nubank-card"));

  const confirmed = await confirmImport({
    userId: user.id,
    documentType: "credit_card_invoice",
    source: "nubank-csv",
    fileName: "Nubank_2026-06-28.csv",
    rows: enrichedRows,
  });
  assert.ok(confirmed.importedCount > 0);
  assert.equal(confirmed.skippedPaymentCount, 1);

  const importedTransactions = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.userId, user.id), eq(transactions.importBatchId, confirmed.batchId)));
  assert.ok(importedTransactions.length > 0);
  assert.ok(importedTransactions.every((transaction) => transaction.accountId === "acc-nubank-card"));
  assert.equal(importedTransactions.some((transaction) => transaction.accountId === "acc-nubank-checking"), false);
  assert.equal(importedTransactions.some((transaction) => transaction.title.includes("Pagamento recebido")), false);
  assert.equal(importedTransactions.some((transaction) => transaction.type === "income"), false);

  const bills = await db.select().from(creditCardBills).where(eq(creditCardBills.userId, user.id));
  const plans = await db.select().from(installmentPlans).where(eq(installmentPlans.userId, user.id));
  assert.ok(bills.length > 0);
  assert.ok(bills.some((bill) => bill.totalAmount > 0));
  assert.ok(plans.length > 0);

  const planIds = plans.map((plan) => plan.id);
  const installmentTransactions = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.userId, user.id), inArray(transactions.installmentPlanId, planIds)));
  assert.ok(installmentTransactions.some((transaction) => transaction.projectionStatus === "reconciled"));
  assert.ok(installmentTransactions.some((transaction) => transaction.projectionStatus === "projected"));
  assert.ok(installmentTransactions.every((transaction) => transaction.creditCardBillId));

  const paymentTransactions = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.userId, user.id), eq(transactions.title, "Pagamento recebido")));
  assert.equal(paymentTransactions.length, 0);

  const realizedMay = await getCashflowByMonth(user.id, 2026, 5, "realized");
  assert.equal(realizedMay.inflow, 0);

  const projectedAugust = await getCashflowByMonth(user.id, 2026, 8, "projected");
  assert.ok(projectedAugust.outflow > 0);
  assert.ok(projectedAugust.items.length > 0);
});

test("Nubank PDF parse pipeline returns statement metadata", async () => {
  await ready;

  const fixture = await createStatementFixture("parse-pipeline", 1_000_00);
  const getDocumentImpl = (() => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async () => ({
        getTextContent: async () => ({
          items: snapshotText().split(/\r?\n/).map((str) => ({ str, hasEOL: true })),
        }),
        cleanup: () => undefined,
      }),
    }),
    destroy: async () => undefined,
  })) as PdfGetDocument;

  const extracted = await extractPdfTextWithGetDocument({ content: new Uint8Array([1, 2, 3]) }, getDocumentImpl);
  const statement = parseNubankStatementPdf({ text: extracted.text, fileName: "NU_122603331_01MAI2026_31MAI2026.pdf" });
  const rows = enrichRows(
    statement.rows,
    await getAllCategories(fixture.userId),
    await getAllTags(fixture.userId),
    [],
    "personal",
    { defaultAccountId: fixture.accountId },
  ).map((row) => ({ ...row, statementMetadata: statement.metadata }));

  assert.equal(statement.source, "nubank-pdf");
  assert.equal(statement.documentType, "statement");
  assert.ok(rows.length > 0);
  assert.equal(statement.metadata.source, "nubank-pdf");
  assert.equal(typeof statement.metadata.closingBalanceCents, "number");
  assert.ok(rows.every((row) => row.accountId === fixture.accountId));
});

test("Nubank PDF parse request rejects payloads above 5 MB", async () => {
  await ready;

  const result = parseRequestSchema.safeParse({
    content: makeDataUrl(Buffer.alloc(5 * 1024 * 1024 + 1)),
    source: "nubank-pdf",
    context: "personal",
    defaultAccountId: "missing-account",
    documentType: "statement",
    fileName: "oversized.pdf",
    fileType: "application/pdf",
  });

  assert.equal(result.success, false);
  assert.match(JSON.stringify(result.error.flatten().fieldErrors), /5 MB/);
});

test("Nubank PDF confirm updates balance only for current statement and stores sanitized metadata", async () => {
  await ready;

  const fixture = await createStatementFixture("current", 1_000_00);
  const confirmed = await confirmPdfStatement(fixture);
  const account = await getAccountById(fixture.userId, fixture.accountId);
  const [batch] = await db.select().from(importBatches).where(eq(importBatches.id, confirmed.batchId));
  const metadataJson = batch.statementMetadataJson ?? "";

  assert.equal(confirmed.balanceUpdated, true);
  assert.equal(account?.balance, fixture.metadata.closingBalanceCents);
  assert.ok(confirmed.importedCount > 0);
  assert.match(metadataJson, /closingBalanceCents/);
  assert.doesNotMatch(metadataJson, /senha|password|Página|Transferência recebida/i);
});

test("Nubank PDF older statement imports rows without overwriting newer balance", async () => {
  await ready;

  const fixture = await createStatementFixture("older", 1_000_00);
  await confirmPdfStatement(fixture);
  const newerBalance = fixture.metadata.closingBalanceCents;
  const olderMetadata: StatementMetadata = {
    ...fixture.metadata,
    periodStart: "2026-04-01",
    periodEnd: "2026-04-30",
    closingBalanceCents: 99_99,
  };

  const olderConfirmed = await confirmPdfStatement({ ...fixture, metadata: olderMetadata });
  const account = await getAccountById(fixture.userId, fixture.accountId);

  assert.equal(olderConfirmed.balanceUpdated, false);
  assert.equal(olderConfirmed.balanceStatus, "older");
  assert.ok(olderConfirmed.importedCount > 0);
  assert.equal(account?.balance, newerBalance);
});

test("Nubank PDF out-of-order statement blocks balance overwrite", async () => {
  await ready;

  const fixture = await createStatementFixture("out-of-order", 1_000_00);
  await confirmPdfStatement(fixture);
  const newerBalance = fixture.metadata.closingBalanceCents;
  const outOfOrderMetadata: StatementMetadata = {
    ...fixture.metadata,
    periodStart: "2026-05-15",
    periodEnd: "2026-06-15",
    closingBalanceCents: 42_00,
  };

  const outOfOrderConfirmed = await confirmPdfStatement({ ...fixture, metadata: outOfOrderMetadata });
  const account = await getAccountById(fixture.userId, fixture.accountId);

  assert.equal(outOfOrderConfirmed.balanceUpdated, false);
  assert.equal(outOfOrderConfirmed.balanceStatus, "out_of_order");
  assert.equal(account?.balance, newerBalance);
});
