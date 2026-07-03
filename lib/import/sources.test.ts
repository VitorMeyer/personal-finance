import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseCsv } from "./csv-parser.ts";
import { mapNubankCsv } from "./sources/index.ts";
import { getDuplicateReason } from "./normalizer.ts";
import type { Transaction } from "@/types/finance";

test("mapNubankCsv parses example fixture and detects installments", () => {
  const fixturePath = path.join(process.cwd(), "arquivosExemplo/Nubank_2026-06-28.csv");
  const content = readFileSync(fixturePath, "utf-8");

  const rows = mapNubankCsv(parseCsv(content));

  assert.ok(rows.length > 0);
  assert.equal(rows[0]?.description, "Dl*99 Ride");
  assert.equal(rows[0]?.type, "expense");
  assert.equal(rows[0]?.rowKind, "invoice_purchase");

  const installmentRow = rows.find((row) => row.description.includes("Parcela 1/3"));
  assert.ok(installmentRow);
  assert.equal(installmentRow?.rowKind, "invoice_installment");
  assert.deepEqual(installmentRow?.installment, {
    current: 1,
    total: 3,
    groupId: "amazonmktplc-novasdnco",
  });
});

test("mapNubankCsv classifies payment received row as invoice payment", () => {
  const rows = mapNubankCsv(
    parseCsv('date,title,amount\n2026-06-28,Pagamento recebido,"- 5.632,26"'),
  );

  assert.equal(rows[0]?.type, "income");
  assert.equal(rows[0]?.rowKind, "invoice_payment");
  assert.equal(rows[0]?.amount, 563226);
});

test("mapNubankCsv classifies credits and fees distinctly", () => {
  const rows = mapNubankCsv(
    parseCsv('date,title,amount\n2026-06-20,Estorno de compra,"- 25,00"\n2026-06-21,IOF de compra internacional,"12,34"'),
  );

  assert.equal(rows[0]?.rowKind, "invoice_refund");
  assert.equal(rows[1]?.rowKind, "invoice_fee");
});

test("mapNubankCsv converts comma decimal amounts to integer cents", () => {
  const rows = mapNubankCsv(
    parseCsv('date,title,amount\n2026-06-28,Transporte,"800,00"'),
  );

  assert.equal(rows[0]?.amount, 80000);
});

test("getDuplicateReason deduplicates prior imported rows by date title and amount", () => {
  const existingTransactions: Transaction[] = [
    {
      id: "txn-1",
      title: "Amazonmktplc*Novasdnco - Parcela 1/3",
      category: "Operacional",
      amount: 10188,
      type: "expense",
      date: "2026-06-03",
      importSource: "nubank-csv",
      installment: { current: 1, total: 3, groupId: "amazonmktplc-novasdnco" },
    },
  ];

  const sameInstallmentReason = getDuplicateReason(
    {
      date: "2026-06-03",
      description: "Amazonmktplc*Novasdnco - Parcela 1/3",
      amount: 10188,
      type: "expense",
      source: "nubank-csv",
      installment: { current: 1, total: 3, groupId: "amazonmktplc-novasdnco" },
    },
    existingTransactions,
  );

  const differentInstallmentReason = getDuplicateReason(
    {
      date: "2026-06-03",
      description: "Amazonmktplc*Novasdnco - Parcela 2/3",
      amount: 10188,
      type: "expense",
      source: "nubank-csv",
      installment: { current: 2, total: 3, groupId: "amazonmktplc-novasdnco" },
    },
    existingTransactions,
  );

  assert.equal(sameInstallmentReason, "Já cadastrada em importação anterior");
  assert.equal(differentInstallmentReason, undefined);
});

test("getDuplicateReason respects selected account when checking duplicates", () => {
  const existingTransactions: Transaction[] = [
    {
      id: "txn-acc-1",
      title: "Dl*99 Ride",
      category: "Mobilidade",
      amount: 1450,
      type: "expense",
      date: "2026-06-08",
      accountId: "acc-credit-card-a",
      importSource: "nubank-csv",
    },
  ];

  const sameAccountReason = getDuplicateReason(
    {
      date: "2026-06-08",
      description: "Dl*99 Ride",
      amount: 1450,
      type: "expense",
      source: "nubank-csv",
    },
    existingTransactions,
  );

  const differentAccountReason = getDuplicateReason(
    {
      date: "2026-06-08",
      description: "Dl*99 Ride",
      amount: 1450,
      type: "expense",
      source: "nubank-csv",
    },
    [],
  );

  assert.equal(sameAccountReason, "Já cadastrada em importação anterior");
  assert.equal(differentAccountReason, undefined);
});

test("getDuplicateReason ignores manual transactions without import source", () => {
  const existingTransactions: Transaction[] = [
    {
      id: "txn-manual-1",
      title: "Dl*99 Ride",
      category: "Mobilidade",
      amount: 1450,
      type: "expense",
      date: "2026-06-08",
    },
  ];

  const duplicateReason = getDuplicateReason(
    {
      date: "2026-06-08",
      description: "Dl*99 Ride",
      amount: 1450,
      type: "expense",
      source: "nubank-csv",
    },
    existingTransactions.filter((transaction) => transaction.importSource === "nubank-csv"),
  );

  assert.equal(duplicateReason, undefined);
});
