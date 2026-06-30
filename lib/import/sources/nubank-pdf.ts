import { parseBRLToCents } from "../../finance/currency.ts";
import type { ParsedRow, StatementMetadata } from "@/types/import";

const SOURCE = "nubank-pdf" as const;
const DOCUMENT_TYPE = "statement" as const;

const MONTHS: Record<string, string> = {
  JAN: "01",
  JANEIRO: "01",
  FEV: "02",
  FEVEREIRO: "02",
  MAR: "03",
  MARCO: "03",
  MARÇO: "03",
  ABR: "04",
  ABRIL: "04",
  MAI: "05",
  MAIO: "05",
  JUN: "06",
  JUNHO: "06",
  JUL: "07",
  JULHO: "07",
  AGO: "08",
  AGOSTO: "08",
  SET: "09",
  SETEMBRO: "09",
  OUT: "10",
  OUTUBRO: "10",
  NOV: "11",
  NOVEMBRO: "11",
  DEZ: "12",
  DEZEMBRO: "12",
};

const INCOME_TOKENS = ["recebida", "recebido", "adicionado", "deposito", "depósito", "rendimento"];
const EXPENSE_TOKENS = ["enviada", "enviado", "pagamento", "compra", "saque", "debito", "débito"];
const DIVIDER_MARKER_PATTERN = /(?:\bTotal de entradas\b|\bTotal de sa[ií]das\b|\bTem alguma d[uú]vida\?|\bCaso a solu[cç][aã]o\b|\bN[aã]o nos responsabilizamos\b|\bAsseguramos a autenticidade\b|\bO saldo l[ií]quido\b|\bExtrato gerado dia\b)/i;

export type ParseNubankStatementPdfInput = {
  text: string;
  fileName?: string;
};

export type ParseNubankStatementPdfResult = {
  source: typeof SOURCE;
  documentType: typeof DOCUMENT_TYPE;
  metadata: StatementMetadata;
  rows: ParsedRow[];
};

export type NubankStatementPdfParserErrorCode =
  | "not_nubank_statement"
  | "missing_period"
  | "missing_closing_balance"
  | "missing_transactions";

export class NubankStatementPdfParserError extends Error {
  readonly code: NubankStatementPdfParserErrorCode;

  constructor(message: string, code: NubankStatementPdfParserErrorCode) {
    super(message);
    this.name = "NubankStatementPdfParserError";
    this.code = code;
  }
}

export function parseNubankStatementPdf(input: ParseNubankStatementPdfInput): ParseNubankStatementPdfResult {
  const lines = normalizeLines(input.text);
  assertNubankStatement(lines);

  const period = extractPeriod(lines);
  const balances = extractBalances(lines);
  const rows = extractRows(lines);

  if (rows.length === 0) {
    throw new NubankStatementPdfParserError(
      "Extrato Nubank incompleto: nenhuma movimentação encontrada.",
      "missing_transactions",
    );
  }

  return {
    source: SOURCE,
    documentType: DOCUMENT_TYPE,
    metadata: {
      source: SOURCE,
      bankName: "nubank",
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      openingBalanceCents: balances.openingBalanceCents,
      closingBalanceCents: balances.closingBalanceCents,
      balanceWillBeUpdated: false,
      balanceUpdateEligibility: "older",
      warningReason: "A elegibilidade para atualizar saldo será calculada na confirmação.",
    },
    rows,
  };
}

function normalizeLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .flatMap(splitEmbeddedMarkersAfterAmount)
    .filter((line) => line.length > 0);
}

function splitEmbeddedMarkersAfterAmount(line: string) {
  const match = line.match(/^(.*?\d{1,3}(?:\.\d{3})*,\d{2})\s+(.+)$/i);
  if (!match || !DIVIDER_MARKER_PATTERN.test(match[2])) return [line];

  const marker = match[2].search(DIVIDER_MARKER_PATTERN);
  if (marker <= 0) return [match[1].trim(), match[2].trim()];

  return [match[1].trim(), match[2].slice(0, marker).trim(), match[2].slice(marker).trim()];
}

function assertNubankStatement(lines: readonly string[]) {
  const normalized = normalizeText(lines.join(" "));
  const isNubank = normalized.includes("nubank") || normalized.includes("nu pagamentos");
  const hasStatementMarkers = normalized.includes("saldo final do periodo") && normalized.includes("movimentacoes");

  if (!isNubank || !hasStatementMarkers) {
    throw new NubankStatementPdfParserError(
      "Arquivo não reconhecido como extrato Nubank de conta.",
      "not_nubank_statement",
    );
  }
}

function extractPeriod(lines: readonly string[]) {
  const periodLine = lines.find(hasPeriodRange);
  const match = periodLine?.match(getPeriodRangePattern());

  if (!match) {
    throw new NubankStatementPdfParserError("Extrato Nubank incompleto: período não encontrado.", "missing_period");
  }

  return {
    periodStart: toIsoDate(match[3], match[2], match[1]),
    periodEnd: toIsoDate(match[6], match[5], match[4]),
  };
}

function hasPeriodRange(line: string) {
  return getPeriodRangePattern().test(line);
}

function getPeriodRangePattern() {
  return /(?:^|\s)(?:a\s+)?(\d{2})\s+DE\s+([A-ZÇ]+)\s+DE\s+(\d{4})\s+(?:a\s+)?(\d{2})\s+DE\s+([A-ZÇ]+)\s+DE\s+(\d{4})/i;
}

function extractBalances(lines: readonly string[]) {
  const summaryEnd = lines.findIndex((line) => normalizeText(line) === "movimentacoes");
  const summaryLines = summaryEnd === -1 ? lines : lines.slice(0, summaryEnd);
  const closingBalanceCents = extractClosingBalance(summaryLines);
  const openingBalanceCents = extractOpeningBalance(summaryLines);

  if (closingBalanceCents === undefined) {
    throw new NubankStatementPdfParserError(
      "Extrato Nubank incompleto: saldo final não encontrado.",
      "missing_closing_balance",
    );
  }

  return { openingBalanceCents, closingBalanceCents };
}

function extractClosingBalance(lines: readonly string[]) {
  const embeddedBalance = lines.map(extractEmbeddedClosingBalance).find((balance) => balance !== undefined);
  if (embeddedBalance !== undefined) return embeddedBalance;

  const labelIndex = lines.findIndex((line) => normalizeText(line) === "saldo final do periodo");
  if (labelIndex === -1) return undefined;

  const nextMoney = lines.slice(labelIndex + 1).find((line) => isMoneyLine(line) || /^R\$\s*/.test(line));
  return nextMoney ? parseBRLToCents(nextMoney) : undefined;
}

function extractEmbeddedClosingBalance(line: string) {
  const match = line.match(/saldo final do per[ií]odo\s+(?:R\$\s*)?([+-]?\s*\d{1,3}(?:\.\d{3})*,\d{2})/i);
  return match ? parseBRLToCents(match[1]) : undefined;
}

function extractOpeningBalance(lines: readonly string[]) {
  const labelIndex = lines.findIndex((line) => normalizeText(line) === "saldo inicial");
  if (labelIndex === -1) return undefined;

  const nextMoney = lines.slice(labelIndex + 1).find(isMoneyLine);
  return nextMoney ? parseBRLToCents(nextMoney) : undefined;
}

function extractRows(lines: readonly string[]): ParsedRow[] {
  const rows: ParsedRow[] = [];
  let currentDate: string | undefined;
  let currentType: ParsedRow["type"] | undefined;
  let descriptionParts: string[] = [];

  for (const line of lines) {
    const dateSection = parseDateSection(line);
    if (dateSection) {
      descriptionParts = [];
      currentDate = dateSection.date;
      currentType = dateSection.type;
      descriptionParts = collectRemainderRows(rows, currentDate, currentType, dateSection.remainder);
      continue;
    }

    const totalSection = parseTotalSection(line);
    if (totalSection) {
      descriptionParts = [];
      currentType = totalSection.type;
      descriptionParts = collectRemainderRows(rows, currentDate, currentType, totalSection.remainder);
      continue;
    }

    if (!currentDate || shouldSkipLine(line)) continue;

    const transaction = extractTransaction(line, descriptionParts);
    if (!transaction) {
      descriptionParts = [...descriptionParts, line];
      continue;
    }

    const description = normalizeDescription(transaction.descriptionParts.join(" "));
    if (description.length === 0 || transaction.amountCents === 0) continue;

    appendRow(rows, currentDate, currentType, transaction);
    descriptionParts = [];
  }

  return rows;
}

function collectRemainderRows(
  rows: ParsedRow[],
  currentDate: string | undefined,
  currentType: ParsedRow["type"] | undefined,
  remainder?: string,
) {
  if (!remainder || !currentDate) return remainder ? [remainder] : [];

  const transaction = extractTransaction(remainder, []);
  if (!transaction) return [remainder];

  appendRow(rows, currentDate, currentType, transaction);
  return [];
}

function appendRow(
  rows: ParsedRow[],
  currentDate: string,
  currentType: ParsedRow["type"] | undefined,
  transaction: { descriptionParts: readonly string[]; amountCents: number },
) {
  const description = normalizeDescription(transaction.descriptionParts.join(" "));
  if (description.length === 0 || transaction.amountCents === 0) return;

  rows.push({
    date: currentDate,
    description,
    amount: Math.abs(transaction.amountCents),
    type: currentType ?? inferTransactionType(description),
    source: SOURCE,
    rowKind: "statement_transaction",
  });
}

function parseDateSection(line: string) {
  const match = line.match(/^(?:.*?\s)?(\d{2})\s+([A-ZÇ]{3,9})\s+(\d{4})(?:\s+(.*))?$/i);
  if (!match) return null;
  const totalSection = parseTotalSection(match[4] ?? "");

  return {
    date: toIsoDate(match[3], match[2], match[1]),
    type: totalSection?.type ?? parseTotalType(match[4] ?? ""),
    remainder: totalSection?.remainder,
  };
}

function parseTotalSection(line: string): { type: ParsedRow["type"]; remainder?: string } | null {
  const type = parseTotalType(line);
  if (!type) return null;

  const match = line.match(/^Total de (?:entradas|sa[ií]das)(?:\s+[+-]?\s*(?:R\$\s*)?\d{1,3}(?:\.\d{3})*,\d{2})?\s*(.*)$/i);
  const remainder = match?.[1]?.trim();
  return { type, remainder: remainder && !parseTotalType(remainder) ? remainder : undefined };
}

function parseTotalType(line: string): ParsedRow["type"] | undefined {
  const normalized = normalizeText(line);
  if (normalized.startsWith("total de entradas")) return "income";
  if (normalized.startsWith("total de saidas")) return "expense";
  return undefined;
}

function extractTransaction(line: string, descriptionParts: readonly string[]) {
  if (isMoneyLine(line)) {
    return { descriptionParts, amountCents: parseBRLToCents(line) };
  }

  const match = line.match(/^(.*?)([+-]?\s*(?:R\$\s*)?\d{1,3}(?:\.\d{3})*,\d{2})$/);
  if (!match || normalizeText(match[1]).startsWith("total de ")) return null;

  return {
    descriptionParts: [...descriptionParts, match[1]],
    amountCents: parseBRLToCents(match[2]),
  };
}

function shouldSkipLine(line: string) {
  const normalized = normalizeText(line);
  return (
    normalized.startsWith("extrato gerado") ||
    normalized.startsWith("tem alguma duvida") ||
    normalized.startsWith("caso a solucao") ||
    normalized.startsWith("nao nos responsabilizamos") ||
    normalized.startsWith("asseguramos a autenticidade") ||
    normalized.startsWith("o saldo liquido") ||
    normalized.startsWith("nu financeira") ||
    normalized.startsWith("cnpj:") ||
    normalized === "nu pagamentos s.a. - instituicao de pagamento"
  );
}

function inferTransactionType(description: string): ParsedRow["type"] {
  const normalized = normalizeText(description);
  if (INCOME_TOKENS.some((token) => normalized.includes(normalizeText(token)))) return "income";
  if (EXPENSE_TOKENS.some((token) => normalized.includes(normalizeText(token)))) return "expense";
  return "expense";
}

function isMoneyLine(line: string) {
  return /^[+-]?\s*(?:R\$\s*)?\d{1,3}(?:\.\d{3})*,\d{2}$/.test(line.trim());
}

function toIsoDate(year: string, monthName: string, day: string) {
  const month = MONTHS[monthName.toUpperCase()];
  if (!month) {
    throw new NubankStatementPdfParserError("Extrato Nubank incompleto: período não encontrado.", "missing_period");
  }

  return `${year}-${month}-${day}`;
}

function normalizeDescription(description: string) {
  return description.replace(/\s+/g, " ").trim();
}

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
