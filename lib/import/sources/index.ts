import type { CsvRow } from "../csv-parser";
import type { ParsedRow } from "@/types/import";
import { parseBRLToCents } from "../../finance/currency.ts";

export function mapNubankCsv(rows: CsvRow[]): ParsedRow[] {
  const result: ParsedRow[] = [];

  for (const row of rows) {
    const date = normalizeDate(row["Data"] ?? row["date"] ?? "");
    const description =
      row["Descrição"] ?? row["description"] ?? row["title"] ?? "";
    const amountStr = row["Valor"] ?? row["amount"] ?? "0";
    const amount = parseBrazilianAmount(amountStr);
    const installment = extractInstallment(description);

    if (!date || !description || amount === 0) {
      continue;
    }

    result.push({
      date,
      description: description.trim(),
      amount: Math.abs(amount),
      type: amount < 0 ? "income" : "expense",
      source: "nubank-csv",
      installment,
    });
  }

  return result;
}

export function mapInterCsv(rows: CsvRow[]): ParsedRow[] {
  const result: ParsedRow[] = [];

  for (const row of rows) {
    const date = normalizeDate(row["Data"] ?? row["date"] ?? "");
    const description = row["Descrição"] ?? row["Historico"] ?? row["description"] ?? "";
    const amountStr = row["Valor"] ?? row["amount"] ?? "0";
    const amount = parseBrazilianAmount(amountStr);
    const installment = extractInstallment(description);

    if (!date || !description || amount === 0) {
      continue;
    }

    result.push({
      date,
      description: description.trim(),
      amount: Math.abs(amount),
      type: amount < 0 ? "expense" : "income",
      source: "inter-csv",
      installment,
    });
  }

  return result;
}

export function mapGenericCsv(rows: CsvRow[], mapping: {
  date: string;
  description: string;
  amount: string;
  type?: string;
  category?: string;
}): ParsedRow[] {
  const result: ParsedRow[] = [];

  for (const row of rows) {
    const date = normalizeDate(row[mapping.date] ?? "");
    const description = row[mapping.description] ?? "";
    const amountStr = row[mapping.amount] ?? "0";
    const amount = parseBrazilianAmount(amountStr);
    const rawCategory = mapping.category ? row[mapping.category] : undefined;
    const installment = extractInstallment(description);

    if (!date || !description || amount === 0) continue;

    let type: "income" | "expense" = amount < 0 ? "expense" : "income";
    if (mapping.type && row[mapping.type]) {
      const typeStr = row[mapping.type].toLowerCase();
      if (typeStr.includes("entrada") || typeStr.includes("crédito") || typeStr.includes("income")) {
        type = "income";
      } else {
        type = "expense";
      }
    }

    result.push({
      date,
      description: description.trim(),
      amount: Math.abs(amount),
      type,
      rawCategory,
      source: "generic-csv",
      installment,
    });
  }

  return result;
}

function normalizeDate(value: string): string | null {
  if (!value) return null;

  const trimmed = value.trim();

  const brMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return trimmed;
  }

  const usMatch = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (usMatch) {
    return `${usMatch[3]}-${usMatch[2]}-${usMatch[1]}`;
  }

  return null;
}

function parseBrazilianAmount(value: string): number {
  return parseBRLToCents(value);
}

function extractInstallment(description: string) {
  const match = description.match(/(?:parcela\s*)?(\d{1,2})\/(\d{1,2})/i);

  if (!match) {
    return undefined;
  }

  const current = Number.parseInt(match[1], 10);
  const total = Number.parseInt(match[2], 10);

  if (!current || !total || current > total) {
    return undefined;
  }

  return {
    current,
    total,
    groupId: normalizeDescription(description),
  };
}

function normalizeDescription(description: string) {
  return description
    .toLowerCase()
    .replace(/(?:parcela\s*)?\d{1,2}\/\d{1,2}/gi, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getImportInstallmentLabel(row: ParsedRow) {
  return row.installment
    ? `Parcela ${row.installment.current}/${row.installment.total}`
    : undefined;
}
