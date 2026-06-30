import type { FinanceContext, Installment } from "@/types/finance";

export type ImportSource = "nubank-csv" | "nubank-pdf" | "inter-csv" | "generic-csv" | "ofx";

export type ImportDocumentMode = "statement" | "credit_card_invoice";

export type ImportRowKind =
  | "statement_transaction"
  | "invoice_purchase"
  | "invoice_payment"
  | "invoice_refund"
  | "invoice_fee"
  | "invoice_installment";

export type InvoiceMeta = {
  creditCardAccountId?: string;
  billReference?: { year: number; month: number };
};

export type StatementBalanceUpdateEligibility = "current" | "older" | "future" | "out_of_order";

export type StatementMetadata = {
  source: Extract<ImportSource, "nubank-pdf" | "ofx">;
  bankName: string;
  periodStart: string;
  periodEnd: string;
  openingBalanceCents?: number;
  closingBalanceCents: number;
  accountName?: string;
  accountDocument?: string;
  balanceWillBeUpdated: boolean;
  balanceUpdateEligibility: StatementBalanceUpdateEligibility;
  warningReason?: string;
  blockReason?: string;
};

export type ParsedRow = {
  date: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  rawCategory?: string;
  source: ImportSource;
  rowKind?: ImportRowKind;
  installment?: Installment;
};

export type EnrichedRow = ParsedRow & {
  context: FinanceContext;
  notes?: string;
  categoryId?: string;
  categoryName?: string;
  tagIds?: string[];
  accountId?: string;
  creditCardBillId?: string;
  invoiceMeta?: InvoiceMeta;
  statementMetadata?: StatementMetadata;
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
