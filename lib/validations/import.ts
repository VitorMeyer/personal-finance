import { z } from "zod";
import { FILE_LIMITS, PDF_MAX_SIZE_LABEL, TEXT_LIMITS } from "./limits.ts";

const moneyInCentsSchema = z.number().int("Valor deve estar em centavos").positive("Valor deve ser positivo");
const balanceInCentsSchema = z.number().int("Saldo deve estar em centavos");
const fileNameSchema = z
  .string()
  .trim()
  .min(1, "Nome do arquivo é obrigatório")
  .max(TEXT_LIMITS.FILE_NAME_MAX_LENGTH, `Nome do arquivo deve ter no máximo ${TEXT_LIMITS.FILE_NAME_MAX_LENGTH} caracteres`);
const fileTypeSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `Tipo de arquivo deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);
const supportedTextFileTypes = new Set(["text/csv", "text/plain", "application/vnd.ms-excel", "application/x-ofx", "application/octet-stream"]);
const passwordSchema = z
  .string()
  .max(TEXT_LIMITS.PASSWORD_MAX_LENGTH, `Senha deve ter no máximo ${TEXT_LIMITS.PASSWORD_MAX_LENGTH} caracteres`);
const textualIdSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `ID deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);
const requiredTextualIdSchema = textualIdSchema.min(1, "ID é obrigatório");
const isoDateStringSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH, `Data deve ter no máximo ${TEXT_LIMITS.ISO_DATE_STRING_MAX_LENGTH} caracteres`);
const requiredIsoDateStringSchema = isoDateStringSchema.min(1, "Data é obrigatória");
const importedDescriptionSchema = z
  .string()
  .trim()
  .min(1, "Descrição é obrigatória")
  .max(TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH, `Descrição deve ter no máximo ${TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH} caracteres`);
const importedNoteSchema = z
  .string()
  .trim()
  .max(
    TEXT_LIMITS.IMPORTED_PDF_NOTE_MAX_LENGTH,
    `Observação importada deve ter no máximo ${TEXT_LIMITS.IMPORTED_PDF_NOTE_MAX_LENGTH} caracteres`,
  );
const categoryNameSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH, `Categoria deve ter no máximo ${TEXT_LIMITS.CATEGORY_NAME_MAX_LENGTH} caracteres`);
const bankNameSchema = z
  .string()
  .trim()
  .min(1, "Banco é obrigatório")
  .max(TEXT_LIMITS.INSTITUTION_NAME_MAX_LENGTH, `Banco deve ter no máximo ${TEXT_LIMITS.INSTITUTION_NAME_MAX_LENGTH} caracteres`);
const accountDocumentSchema = z
  .string()
  .trim()
  .max(TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH, `Documento deve ter no máximo ${TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH} caracteres`);

export const importSourceSchema = z.enum(["nubank-csv", "nubank-pdf", "inter-csv", "generic-csv", "ofx"]);

export const importDocumentModeSchema = z.preprocess(
  (value) => (value === "invoice" ? "credit_card_invoice" : value),
  z.enum(["statement", "credit_card_invoice"]),
);

export const importRowKindSchema = z.enum([
  "statement_transaction",
  "invoice_purchase",
  "invoice_payment",
  "invoice_refund",
  "invoice_fee",
  "invoice_installment",
]);

const invoiceMetaSchema = z.object({
  creditCardAccountId: textualIdSchema.optional(),
  billReference: z
    .object({
      year: z.number().int(),
      month: z.number().int().min(1).max(12),
    })
    .optional(),
});

export const statementBalanceUpdateEligibilitySchema = z.enum(["current", "older", "future", "out_of_order"]);

export const statementMetadataSchema = z
  .object({
    source: z.enum(["nubank-pdf", "ofx"]),
    bankName: bankNameSchema,
    periodStart: requiredIsoDateStringSchema.regex(/^\d{4}-\d{2}-\d{2}$/),
    periodEnd: requiredIsoDateStringSchema.regex(/^\d{4}-\d{2}-\d{2}$/),
    openingBalanceCents: balanceInCentsSchema.optional(),
    closingBalanceCents: balanceInCentsSchema,
    accountName: z
      .string()
      .trim()
      .max(TEXT_LIMITS.ACCOUNT_NAME_MAX_LENGTH, `Conta deve ter no máximo ${TEXT_LIMITS.ACCOUNT_NAME_MAX_LENGTH} caracteres`)
      .optional(),
    accountDocument: accountDocumentSchema.optional(),
    balanceWillBeUpdated: z.boolean(),
    balanceUpdateEligibility: statementBalanceUpdateEligibilitySchema,
    warningReason: importedNoteSchema.optional(),
    blockReason: importedNoteSchema.optional(),
  })
  .superRefine((metadata, ctx) => {
    if (metadata.balanceWillBeUpdated && metadata.balanceUpdateEligibility !== "current") {
      ctx.addIssue({
        code: "custom",
        path: ["balanceWillBeUpdated"],
        message: "Apenas extrato atual pode atualizar saldo",
      });
    }
  });

export const columnMappingSchema = z.object({
  date: requiredTextualIdSchema,
  description: requiredTextualIdSchema,
  amount: requiredTextualIdSchema,
  type: textualIdSchema.optional(),
  category: textualIdSchema.optional(),
});

export const parseRequestSchema = z
  .object({
    source: importSourceSchema.optional(),
    content: z.string().min(1, "Conteúdo do arquivo é obrigatório"),
    columnMapping: columnMappingSchema.optional(),
    context: z.enum(["personal", "business"]),
    defaultAccountId: textualIdSchema.optional(),
    documentType: importDocumentModeSchema.optional(),
    creditCardAccountId: textualIdSchema.optional(),
    fileName: fileNameSchema.optional(),
    fileType: fileTypeSchema.optional(),
    password: z.preprocess((value) => (value === "" ? undefined : value), passwordSchema.optional()),
  })
  .superRefine((request, ctx) => {
    if (request.source !== "nubank-pdf") {
      if (request.fileName && !hasSupportedTextFileExtension(request.fileName)) {
        ctx.addIssue({ code: "custom", path: ["fileName"], message: "Arquivo deve ter extensão .csv, .txt ou .ofx" });
      }

      if (request.fileType && !supportedTextFileTypes.has(request.fileType)) {
        ctx.addIssue({ code: "custom", path: ["fileType"], message: "Arquivo deve ser CSV, TXT ou OFX" });
      }

      if (getTextByteLength(request.content) > FILE_LIMITS.CSV_TEXT_MAX_BYTES) {
        ctx.addIssue({ code: "custom", path: ["content"], message: "Arquivo deve ter no máximo 5 MB" });
      }
      return;
    }

    if (request.documentType && request.documentType !== "statement") {
      ctx.addIssue({ code: "custom", path: ["documentType"], message: "PDF Nubank deve ser extrato" });
    }

    if (request.fileType && request.fileType !== "application/pdf") {
      ctx.addIssue({ code: "custom", path: ["fileType"], message: "Arquivo deve ser PDF" });
    }

    if (!request.fileName) {
      ctx.addIssue({ code: "custom", path: ["fileName"], message: "Nome do arquivo PDF é obrigatório" });
    }

    if (request.fileName && !request.fileName.toLowerCase().endsWith(".pdf")) {
      ctx.addIssue({ code: "custom", path: ["fileName"], message: "Arquivo deve ter extensão .pdf" });
    }

    if (getBase64DecodedByteLength(request.content) > FILE_LIMITS.PDF_MAX_BYTES) {
      ctx.addIssue({ code: "custom", path: ["content"], message: `PDF deve ter no máximo ${PDF_MAX_SIZE_LABEL}` });
    }
  });

export const enrichRowSchema = z.object({
  date: requiredIsoDateStringSchema,
  description: importedDescriptionSchema,
  amount: moneyInCentsSchema,
  type: z.enum(["income", "expense"]),
  rawCategory: categoryNameSchema.optional(),
  source: importSourceSchema,
  rowKind: importRowKindSchema.optional(),
  context: z.enum(["personal", "business"]),
  notes: importedNoteSchema.optional(),
  installment: z
    .object({
      current: z.number().int().positive(),
      total: z.number().int().positive(),
      groupId: textualIdSchema.optional(),
    })
    .optional(),
  categoryId: textualIdSchema.optional(),
  categoryName: categoryNameSchema.optional(),
  tagIds: z.array(textualIdSchema).optional(),
  accountId: textualIdSchema.optional(),
  creditCardBillId: textualIdSchema.optional(),
  invoiceMeta: invoiceMetaSchema.optional(),
  statementMetadata: statementMetadataSchema.optional(),
  isDuplicate: z.boolean().optional(),
  duplicateReason: importedNoteSchema.optional(),
});

export const confirmRequestSchema = z.object({
  rows: z.array(enrichRowSchema).min(1, "Pelo menos uma linha é obrigatória"),
  source: importSourceSchema,
  fileName: fileNameSchema,
  documentType: importDocumentModeSchema.optional(),
  statementMetadata: statementMetadataSchema.optional(),
  updateAccountBalance: z.boolean().optional(),
});

function getBase64DecodedByteLength(content: string) {
  const base64 = content.replace(/^data:application\/pdf;base64,/, "").replace(/\s/g, "");
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;

  return Math.floor((base64.length * 3) / 4) - padding;
}

function getTextByteLength(content: string) {
  return new TextEncoder().encode(content).byteLength;
}

function hasSupportedTextFileExtension(fileName: string) {
  const normalizedFileName = fileName.toLowerCase();
  return normalizedFileName.endsWith(".csv") || normalizedFileName.endsWith(".txt") || normalizedFileName.endsWith(".ofx");
}

export type ParseRequest = z.infer<typeof parseRequestSchema>;
export type ConfirmRequest = z.infer<typeof confirmRequestSchema>;
