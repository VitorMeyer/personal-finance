import type { FinanceContext, Installment } from "@/types/finance";

export type ImportSource = "nubank-csv" | "inter-csv" | "generic-csv";

export type ParsedRow = {
  date: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  rawCategory?: string;
  source: ImportSource;
  installment?: Installment;
};

export type EnrichedRow = ParsedRow & {
  context: FinanceContext;
  notes?: string;
  categoryId?: string;
  categoryName?: string;
  tagIds?: string[];
  accountId?: string;
  isDuplicate?: boolean;
  duplicateReason?: string;
  reviewMessage?: string;
};

export type ImportBatch = {
  id: string;
  fileName: string;
  source: ImportSource;
  rowCount: number;
  importedAt: string;
};

export type ColumnMapping = {
  date: string;
  description: string;
  amount: string;
  type?: string;
  category?: string;
};
