import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseNubankStatementPdf, NubankStatementPdfParserError } from "./nubank-pdf.ts";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function readSnapshot() {
  return readFileSync(path.join(process.cwd(), "lib/import/sources/nubank-pdf-snapshot.txt"), "utf-8");
}

function getParserError(text: string) {
  try {
    parseNubankStatementPdf({ text });
  } catch (error) {
    assert.ok(error instanceof NubankStatementPdfParserError);
    return error;
  }

  assert.fail("Expected parseNubankStatementPdf to throw");
}

test("parseNubankStatementPdf extracts metadata and statement rows from text snapshot", () => {
  // Arrange
  const text = readSnapshot();

  // Act
  const result = parseNubankStatementPdf({ text, fileName: "NU_122603331_01MAI2026_31MAI2026.pdf" });

  // Assert
  assert.equal(result.source, "nubank-pdf");
  assert.equal(result.documentType, "statement");
  assert.equal(result.metadata.periodStart, "2026-05-01");
  assert.equal(result.metadata.periodEnd, "2026-05-31");
  assert.equal(result.metadata.closingBalanceCents, 147550);
  assert.ok(result.rows.length > 0);
  assert.ok(result.rows.every((row) => ISO_DATE_PATTERN.test(row.date)));
  assert.ok(result.rows.every((row) => Number.isInteger(row.amount)));
  assert.ok(result.rows.every((row) => !/saldo final/i.test(row.description)));
});

test("parseNubankStatementPdf preserves statement transaction semantics", () => {
  // Arrange
  const text = readSnapshot();

  // Act
  const result = parseNubankStatementPdf({ text });

  // Assert
  assert.deepEqual(
    result.rows.map((row) => ({ date: row.date, amount: row.amount, type: row.type, source: row.source, rowKind: row.rowKind })),
    [
      { date: "2026-05-01", amount: 100000, type: "income", source: "nubank-pdf", rowKind: "statement_transaction" },
      { date: "2026-05-02", amount: 2000, type: "expense", source: "nubank-pdf", rowKind: "statement_transaction" },
      { date: "2026-05-03", amount: 50, type: "income", source: "nubank-pdf", rowKind: "statement_transaction" },
      { date: "2026-05-04", amount: 500, type: "expense", source: "nubank-pdf", rowKind: "statement_transaction" },
    ],
  );
});

test("parseNubankStatementPdf handles compact Nubank PDF text layout", () => {
  // Arrange
  const text = [
    "Vitor Eduardo Santos Meyer",
    "•••.365.946-•• 0001 CPF Agência Conta 12260333-1 a 01 DE MAIO DE 2026 31 DE MAIO DE 2026 VALORES EM R$ Saldo final do período R$ 2.619,68 Saldo inicial Rendimento líquido",
    "Total de entradas",
    "Total de saídas Saldo final do período 1.528,08 +0,00",
    "+8.397,59",
    "-7.305,99 2.619,68 Movimentações 01 MAI 2026 Total de saídas - 100,00 Transferência enviada pelo Pix Eliane Ferreira dos Santos - •••.803.046-•• - NU",
    "PAGAMENTOS - IP (0260) Agência: 1 Conta:",
    "81875094-5",
    "100,00",
    "13 MAI 2026 Total de entradas + 97,59 Valor adicionado na conta por cartão",
    "de crédito",
    "97,59",
  ].join("\n");

  // Act
  const result = parseNubankStatementPdf({ text, fileName: "NU_122603331_01MAI2026_31MAI2026.pdf" });

  // Assert
  assert.equal(result.metadata.periodStart, "2026-05-01");
  assert.equal(result.metadata.periodEnd, "2026-05-31");
  assert.equal(result.metadata.closingBalanceCents, 261968);
  assert.equal(result.rows.length, 2);
  assert.deepEqual(
    result.rows.map((row) => ({ date: row.date, amount: row.amount, type: row.type })),
    [
      { date: "2026-05-01", amount: 10000, type: "expense" },
      { date: "2026-05-13", amount: 9759, type: "income" },
    ],
  );
});

test("parseNubankStatementPdf separates transaction value from next daily total header", () => {
  // Arrange
  const text = [
    "Nubank",
    "a 01 DE MAIO DE 2026 31 DE MAIO DE 2026",
    "Saldo final do período R$ 2.619,68",
    "Movimentações",
    "27 MAI 2026 Total de entradas + 8.300,00 Transferência Recebida Késsia Paula Moreira - •••.131.286-•• - NU",
    "PAGAMENTOS - IP (0260) Agência: 1 Conta:",
    "96522308-4",
    "750,00 Total de saídas - 160,00 Transferência enviada pelo Pix ESPACO JULIA SANTOS PSICOLOGIA - 64.962.409",
    "/0001-71 - COOP SICREDI ORIGENS RS Agência:",
    "116 Conta: 93702-3",
    "160,00",
    "28 MAI 2026 Total de saídas - 5.632,26 Pagamento de fatura 5.632,26 O saldo líquido corresponde ao total de depósitos e rendimentos em conta, não considerando movimentações feitas após a data mencionada.",
  ].join("\n");

  // Act
  const result = parseNubankStatementPdf({ text });

  // Assert
  assert.deepEqual(
    result.rows.map((row) => ({ date: row.date, amount: row.amount, type: row.type, description: row.description })),
    [
      {
        date: "2026-05-27",
        amount: 75000,
        type: "income",
        description: "Transferência Recebida Késsia Paula Moreira - •••.131.286-•• - NU PAGAMENTOS - IP (0260) Agência: 1 Conta: 96522308-4",
      },
      {
        date: "2026-05-27",
        amount: 16000,
        type: "expense",
        description: "Transferência enviada pelo Pix ESPACO JULIA SANTOS PSICOLOGIA - 64.962.409 /0001-71 - COOP SICREDI ORIGENS RS Agência: 116 Conta: 93702-3",
      },
      {
        date: "2026-05-28",
        amount: 563226,
        type: "expense",
        description: "Pagamento de fatura",
      },
    ],
  );
});

test("parseNubankStatementPdf separates transaction value from footer text", () => {
  // Arrange
  const text = [
    "Nubank",
    "a 01 DE MAIO DE 2026 31 DE MAIO DE 2026",
    "Saldo final do período R$ 2.619,68",
    "Movimentações",
    "25 MAI 2026 Total de saídas - 40,00 Transferência enviada pelo Pix BENEFICIARIO EXEMPLO - 00.000.000/0001-00 - BANCO EXEMPLO",
    "INSTITUICAO EXEMPLO (0000) Agência: 1 Conta:",
    "123456-7",
    "40,00 Tem alguma dúvida? Mande uma mensagem para nosso time de atendimento pelo chat do app ou ligue 4020 0185 (capitais e regiões",
    "metropolitanas) ou 0800 591 2117 (demais localidades). Atendimento 24h.",
  ].join("\n");

  // Act
  const result = parseNubankStatementPdf({ text });

  // Assert
  assert.deepEqual(
    result.rows.map((row) => ({ date: row.date, amount: row.amount, type: row.type, description: row.description })),
    [
      {
        date: "2026-05-25",
        amount: 4000,
        type: "expense",
        description: "Transferência enviada pelo Pix BENEFICIARIO EXEMPLO - 00.000.000/0001-00 - BANCO EXEMPLO INSTITUICAO EXEMPLO (0000) Agência: 1 Conta: 123456-7",
      },
    ],
  );
});

test("parseNubankStatementPdf rejects non-Nubank statement text", () => {
  // Arrange
  const text = "Banco exemplo\nMovimentacoes\nSaldo final do periodo\nR$ 1,00";

  // Act
  const error = getParserError(text);

  // Assert
  assert.equal(error.code, "not_nubank_statement");
});

test("parseNubankStatementPdf rejects Nubank text without closing balance", () => {
  // Arrange
  const text = "Nubank\n01 DE MAIO DE 2026 a 31 DE MAIO DE 2026\nSaldo final do periodo\nMovimentacoes\n01 MAI 2026\nPix recebido R$ 1,00";

  // Act
  const error = getParserError(text);

  // Assert
  assert.equal(error.code, "missing_closing_balance");
});

test("parseNubankStatementPdf rejects statements without transactions", () => {
  // Arrange
  const text = "Nubank\n01 DE MAIO DE 2026 a 31 DE MAIO DE 2026\nSaldo final do periodo\nR$ 1,00\nMovimentacoes";

  // Act
  const error = getParserError(text);

  // Assert
  assert.equal(error.code, "missing_transactions");
});
