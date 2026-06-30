import test from "node:test";
import assert from "node:assert/strict";

import { ImportDocumentSelectionError, resolveImportDocumentSelection } from "./document-mode.ts";
import type { Account } from "@/types/finance";

const accounts: Account[] = [
  { id: "acc-checking", name: "Conta", type: "checking", context: "personal", balance: 0, currency: "BRL" },
  { id: "acc-card", name: "Cartão", type: "credit_card", context: "personal", balance: 0, currency: "BRL" },
  { id: "acc-business", name: "PJ", type: "checking", context: "business", balance: 0, currency: "BRL" },
];

test("resolveImportDocumentSelection selects statement account by mode", () => {
  const result = resolveImportDocumentSelection({
    accounts,
    context: "personal",
    documentType: "statement",
    defaultAccountId: "acc-checking",
  });

  assert.equal(result.documentType, "statement");
  assert.equal(result.accountId, "acc-checking");
  assert.equal(result.creditCardAccount, undefined);
});

test("resolveImportDocumentSelection selects credit card account for invoice mode", () => {
  const result = resolveImportDocumentSelection({
    accounts,
    context: "personal",
    documentType: "credit_card_invoice",
    creditCardAccountId: "acc-card",
  });

  assert.equal(result.documentType, "credit_card_invoice");
  assert.equal(result.accountId, "acc-card");
  assert.equal(result.creditCardAccount?.type, "credit_card");
});

test("resolveImportDocumentSelection rejects missing account for selected mode", () => {
  assert.throws(
    () => resolveImportDocumentSelection({ accounts, context: "personal", documentType: "statement" }),
    ImportDocumentSelectionError,
  );
  assert.throws(
    () => resolveImportDocumentSelection({ accounts, context: "personal", documentType: "credit_card_invoice" }),
    ImportDocumentSelectionError,
  );
});

test("resolveImportDocumentSelection rejects wrong account type and context", () => {
  assert.throws(
    () => resolveImportDocumentSelection({
      accounts,
      context: "personal",
      documentType: "statement",
      defaultAccountId: "acc-card",
    }),
    /Extrato/,
  );
  assert.throws(
    () => resolveImportDocumentSelection({
      accounts,
      context: "personal",
      documentType: "credit_card_invoice",
      creditCardAccountId: "acc-business",
    }),
    /cartão/,
  );
});
