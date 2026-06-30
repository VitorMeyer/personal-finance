import assert from "node:assert/strict";
import test from "node:test";

import { buildConfirmImportRequest } from "./confirm-request.ts";

test("buildConfirmImportRequest preserves credit card invoice document type", () => {
  const request = buildConfirmImportRequest({
    rows: [
      {
        description: "Compra cartão",
        source: "nubank-csv",
        amount: 100_00,
        type: "expense",
        date: "2026-05-22",
        context: "personal",
        rowKind: "invoice_purchase",
        accountId: "card-1",
      },
    ],
    source: "nubank-csv",
    fileName: "Nubank.csv",
    documentType: "credit_card_invoice",
  });

  assert.equal(request.documentType, "credit_card_invoice");
});
