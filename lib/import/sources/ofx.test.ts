import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { OfxParserError, parseOfxStatement } from "./ofx.ts";

function readOfxFixture() {
  return readFileSync(path.join(process.cwd(), "arquivosExemplo/NU_122603331_01ABR2026_30ABR2026.ofx"), "utf-8");
}

function getParserError(content: string) {
  try {
    parseOfxStatement({ content });
  } catch (error) {
    assert.ok(error instanceof OfxParserError);
    return error;
  }

  assert.fail("Expected parseOfxStatement to throw");
}

test("parseOfxStatement extracts metadata and rows from Nubank OFX", () => {
  // Arrange
  const content = readOfxFixture();

  // Act
  const result = parseOfxStatement({ content });

  // Assert
  assert.equal(result.source, "ofx");
  assert.equal(result.documentType, "statement");
  assert.equal(result.metadata.source, "ofx");
  assert.equal(result.metadata.bankName, "NU PAGAMENTOS S.A.");
  assert.equal(result.metadata.periodStart, "2026-04-01");
  assert.equal(result.metadata.periodEnd, "2026-04-30");
  assert.equal(result.metadata.closingBalanceCents, 152808);
  assert.equal(result.rows.length, 19);
  assert.ok(result.rows.every((row) => row.source === "ofx"));
  assert.ok(result.rows.every((row) => row.rowKind === "statement_transaction"));
});

test("parseOfxStatement preserves amount signs as income and expense", () => {
  // Arrange
  const content = readOfxFixture();

  // Act
  const result = parseOfxStatement({ content });

  // Assert
  assert.deepEqual(
    result.rows.slice(0, 2).map((row) => ({ date: row.date, amount: row.amount, type: row.type, description: row.description })),
    [
      {
        date: "2026-04-02",
        amount: 35000,
        type: "income",
        description: "Transferência Recebida - Eliane Ferreira dos Santos - •••.803.046-•• - NU PAGAMENTOS - IP (0260) Agência: 1 Conta: 81875094-5",
      },
      {
        date: "2026-04-07",
        amount: 16000,
        type: "expense",
        description: "Transferência enviada pelo Pix - ESPACO JULIA SANTOS PSICOLOGIA - 64.962.409/0001-71 - COOP SICREDI ORIGENS RS Agência: 116 Conta: 93702-3",
      },
    ],
  );
});

test("parseOfxStatement rejects non-OFX content", () => {
  // Arrange
  const content = "Data,Descrição,Valor\n2026-04-01,Teste,10";

  // Act
  const error = getParserError(content);

  // Assert
  assert.equal(error.code, "not_ofx_statement");
});
