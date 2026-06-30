import type { ParsedRow, StatementMetadata } from "@/types/import";

const SOURCE = "ofx" as const;
const DOCUMENT_TYPE = "statement" as const;

export type ParseOfxStatementInput = {
  content: string;
};

export type ParseOfxStatementResult = {
  source: typeof SOURCE;
  documentType: typeof DOCUMENT_TYPE;
  metadata: StatementMetadata;
  rows: ParsedRow[];
};

export type OfxParserErrorCode =
  | "not_ofx_statement"
  | "missing_period"
  | "missing_closing_balance"
  | "missing_transactions";

export class OfxParserError extends Error {
  readonly code: OfxParserErrorCode;

  constructor(message: string, code: OfxParserErrorCode) {
    super(message);
    this.name = "OfxParserError";
    this.code = code;
  }
}

export function parseOfxStatement(input: ParseOfxStatementInput): ParseOfxStatementResult {
  assertOfx(input.content);

  const bankName = getTagValue(input.content, "ORG") ?? "OFX";
  const periodStart = toIsoDate(getTagValue(input.content, "DTSTART"));
  const periodEnd = toIsoDate(getTagValue(input.content, "DTEND"));
  const closingBalanceCents = parseOfxAmount(getTagValue(input.content, "BALAMT"));
  const rows = parseTransactions(input.content);

  if (!periodStart || !periodEnd) {
    throw new OfxParserError("OFX incompleto: período não encontrado.", "missing_period");
  }

  if (closingBalanceCents === undefined) {
    throw new OfxParserError("OFX incompleto: saldo final não encontrado.", "missing_closing_balance");
  }

  if (rows.length === 0) {
    throw new OfxParserError("OFX incompleto: nenhuma movimentação encontrada.", "missing_transactions");
  }

  return {
    source: SOURCE,
    documentType: DOCUMENT_TYPE,
    metadata: {
      source: SOURCE,
      bankName,
      periodStart,
      periodEnd,
      closingBalanceCents,
      accountName: getAccountName(input.content),
      balanceWillBeUpdated: false,
      balanceUpdateEligibility: "older",
      warningReason: "A elegibilidade para atualizar saldo será calculada na confirmação.",
    },
    rows,
  };
}

function assertOfx(content: string) {
  const normalized = content.toUpperCase();
  if (!normalized.includes("<OFX>") || !normalized.includes("<STMTRS>")) {
    throw new OfxParserError("Arquivo não reconhecido como extrato OFX.", "not_ofx_statement");
  }
}

function parseTransactions(content: string): ParsedRow[] {
  return getTagBlocks(content, "STMTTRN")
    .map(parseTransaction)
    .filter((row): row is ParsedRow => Boolean(row));
}

function parseTransaction(block: string): ParsedRow | null {
  const date = toIsoDate(getTagValue(block, "DTPOSTED"));
  const amountCents = parseOfxAmount(getTagValue(block, "TRNAMT"));
  const description = normalizeDescription(getTagValue(block, "MEMO") ?? getTagValue(block, "NAME") ?? "");

  if (!date || amountCents === undefined || amountCents === 0 || !description) return null;

  return {
    date,
    description,
    amount: Math.abs(amountCents),
    type: amountCents < 0 ? "expense" : "income",
    source: SOURCE,
    rowKind: "statement_transaction",
  };
}

function getTagBlocks(content: string, tagName: string) {
  const pattern = new RegExp(`<${tagName}>([\\s\\S]*?)<\\/${tagName}>`, "gi");
  return Array.from(content.matchAll(pattern), (match) => match[1]);
}

function getTagValue(content: string, tagName: string) {
  const paired = new RegExp(`<${tagName}>([\\s\\S]*?)<\\/${tagName}>`, "i").exec(content);
  if (paired) return decodeEntities(paired[1].trim());

  const sgml = new RegExp(`<${tagName}>([^<\\r\\n]+)`, "i").exec(content);
  return sgml ? decodeEntities(sgml[1].trim()) : undefined;
}

function getAccountName(content: string) {
  const bankId = getTagValue(content, "BANKID");
  const branchId = getTagValue(content, "BRANCHID");
  const accountId = getTagValue(content, "ACCTID");

  return [bankId ? `Banco ${bankId}` : undefined, branchId ? `Ag. ${branchId}` : undefined, accountId ? `Conta ${accountId}` : undefined]
    .filter(Boolean)
    .join(" · ") || undefined;
}

function toIsoDate(value?: string) {
  const match = value?.match(/^(\d{4})(\d{2})(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : undefined;
}

function parseOfxAmount(value?: string) {
  const match = value?.trim().match(/^([+-]?)(\d+)(?:[.,](\d{1,2}))?$/);
  if (!match) return undefined;

  const sign = match[1] === "-" ? -1 : 1;
  const whole = Number.parseInt(match[2], 10);
  const cents = Number.parseInt((match[3] ?? "0").padEnd(2, "0"), 10);

  return sign * (whole * 100 + cents);
}

function normalizeDescription(description: string) {
  return description.replace(/\s+/g, " ").trim();
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
