import { NextRequest, NextResponse } from "next/server.js";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { classifyNubankStatementPeriod, ensureUncategorizedCategory, getAllAccounts, getAllCategories, getAllTags, getImportedTransactionsBySource } from "@/lib/db/data-access";
import { getBillReference } from "@/lib/finance/credit-card-bills";
import { parseCsv } from "@/lib/import/csv-parser";
import { ImportDocumentSelectionError, resolveImportDocumentSelection } from "@/lib/import/document-mode";
import { extractPdfText, PdfExtractorError } from "@/lib/import/pdf-extractor";
import { detectSource, mapGenericCsv, mapInterCsv, mapNubankCsv, NubankStatementPdfParserError, OfxParserError, parseNubankStatementPdf, parseOfxStatement } from "@/lib/import/sources";
import { enrichRows } from "@/lib/import/normalizer";
import { parseRequestSchema } from "@/lib/validations/import";
import type { Account } from "@/types/finance";
import type { ParsedRow, StatementMetadata } from "@/types/import";
import type { ParseRequest } from "@/lib/validations/import";

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const body = await request.json();
  const parsed = parseRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { content, columnMapping, context, defaultAccountId, documentType, creditCardAccountId } = parsed.data;

  if (parsed.data.source === "nubank-pdf") {
    return parseNubankPdfImport({ userId: user.id, request: parsed.data });
  }

  if (parsed.data.source === "ofx") {
    return parseOfxImport({ userId: user.id, request: parsed.data });
  }

  const csvRows = parseCsv(content);
  if (csvRows.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma linha encontrada no arquivo" },
      { status: 400 },
    );
  }

  const source = parsed.data.source ?? detectSource(csvRows);

  let parsedRows: ParsedRow[] = [];
  switch (source) {
    case "nubank-csv":
      parsedRows = mapNubankCsv(csvRows);
      break;
    case "inter-csv":
      parsedRows = mapInterCsv(csvRows);
      break;
    case "generic-csv":
      if (!columnMapping) {
        return NextResponse.json(
          { error: "Mapeamento de colunas obrigatório para CSV genérico" },
          { status: 400 },
        );
      }
      parsedRows = mapGenericCsv(csvRows, columnMapping);
      break;
    case "ofx":
      return NextResponse.json(
        { error: "Arquivo OFX deve ser processado como OFX" },
        { status: 400 },
      );
  }

  if (parsedRows.length === 0) {
    return NextResponse.json(
      { error: "Nenhuma transação válida encontrada no arquivo" },
      { status: 400 },
    );
  }

  const accounts = await getAllAccounts(user.id);
  let selection;
  try {
    selection = resolveImportDocumentSelection({
      accounts,
      context,
      defaultAccountId,
      documentType,
      creditCardAccountId,
    });
  } catch (error) {
    if (error instanceof ImportDocumentSelectionError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  // Calculate bill reference month for credit card invoices
  let billReferenceMonth: { year: number; month: number } | undefined;
  if (selection.documentType === "credit_card_invoice") {
    const creditCardAccount = selection.creditCardAccount;

    if (creditCardAccount?.creditCardOpeningDay) {
      const firstDate = parsedRows[0].date;
      billReferenceMonth = getBillReference(firstDate, {
        id: creditCardAccount.id,
        creditCardOpeningDay: creditCardAccount.creditCardOpeningDay,
        creditCardDueDay: creditCardAccount.creditCardDueDay,
        creditCardPaymentDay: creditCardAccount.creditCardPaymentDay,
      });
    }
  }

  await ensureUncategorizedCategory(user.id);

  const [categories, tags, existingTransactions] = await Promise.all([
    getAllCategories(user.id),
    getAllTags(user.id),
    getImportedTransactionsBySource(user.id, source),
  ]);

  const enrichedRows = enrichRows(
    parsedRows,
    categories,
    tags,
    existingTransactions,
    context,
    {
      defaultAccountId: selection.accountId,
      invoiceMeta: selection.documentType === "credit_card_invoice"
        ? { creditCardAccountId: selection.accountId, billReference: billReferenceMonth }
        : undefined,
    },
  );

  return NextResponse.json({
    rows: enrichedRows,
    total: enrichedRows.length,
    source,
    documentType: selection.documentType,
  });
}

type ParseNubankPdfImportInput = {
  userId: string;
  request: ParseRequest;
};

type ParseOfxImportInput = {
  userId: string;
  request: ParseRequest;
};

async function parseOfxImport({ userId, request }: ParseOfxImportInput) {
  const accounts = await getAllAccounts(userId);

  try {
    const selection = resolveStatementSelection(accounts, request);
    const account = getSelectedAccount(accounts, selection.accountId);
    const statement = parseOfxStatement({ content: request.content });
    const statementMetadata = await buildStatementMetadata({
      userId,
      accountId: selection.accountId,
      account,
      metadata: statement.metadata,
    });

    await ensureUncategorizedCategory(userId);

    const [categories, tags, existingTransactions] = await Promise.all([
      getAllCategories(userId),
      getAllTags(userId),
      getImportedTransactionsBySource(userId, statement.source),
    ]);

    const enrichedRows = enrichRows(
      statement.rows,
      categories,
      tags,
      existingTransactions,
      request.context,
      { defaultAccountId: selection.accountId },
    ).map((row) => ({ ...row, statementMetadata }));

    return NextResponse.json({
      rows: enrichedRows,
      total: enrichedRows.length,
      source: statement.source,
      documentType: statement.documentType,
      statementMetadata,
      currentAccountBalanceCents: account?.balance,
      balanceDifferenceCents: getBalanceDifference(account, statementMetadata),
      balanceWillBeUpdated: statementMetadata.balanceWillBeUpdated,
      balanceUpdateEligibility: statementMetadata.balanceUpdateEligibility,
      balanceStatus: statementMetadata.balanceUpdateEligibility,
    });
  } catch (error) {
    return handleOfxParseError(error);
  }
}

async function parseNubankPdfImport({ userId, request }: ParseNubankPdfImportInput) {
  const accounts = await getAllAccounts(userId);

  try {
    const selection = resolveStatementSelection(accounts, request);
    const account = getSelectedAccount(accounts, selection.accountId);
    const extractedPdf = await extractPdfText({ content: request.content, password: request.password });
    const statement = parseNubankStatementPdfOrDiagnostic(extractedPdf, request.fileName);

    if (statement instanceof Response) {
      return statement;
    }

    const statementMetadata = await buildStatementMetadata({
      userId,
      accountId: selection.accountId,
      account,
      metadata: statement.metadata,
    });

    await ensureUncategorizedCategory(userId);

    const [categories, tags, existingTransactions] = await Promise.all([
      getAllCategories(userId),
      getAllTags(userId),
      getImportedTransactionsBySource(userId, statement.source),
    ]);

    const enrichedRows = enrichRows(
      statement.rows,
      categories,
      tags,
      existingTransactions,
      request.context,
      { defaultAccountId: selection.accountId },
    ).map((row) => ({ ...row, statementMetadata }));

    return NextResponse.json({
      rows: enrichedRows,
      total: enrichedRows.length,
      source: statement.source,
      documentType: statement.documentType,
      statementMetadata,
      currentAccountBalanceCents: account?.balance,
      balanceDifferenceCents: getBalanceDifference(account, statementMetadata),
      balanceWillBeUpdated: statementMetadata.balanceWillBeUpdated,
      balanceUpdateEligibility: statementMetadata.balanceUpdateEligibility,
      balanceStatus: statementMetadata.balanceUpdateEligibility,
      diagnostic: buildPdfParseDiagnostic("parsed", extractedPdf, request.fileName),
    });
  } catch (error) {
    return handleNubankPdfParseError(error);
  }
}

function parseNubankStatementPdfOrDiagnostic(
  extractedPdf: Awaited<ReturnType<typeof extractPdfText>>,
  fileName?: string,
) {
  try {
    return parseNubankStatementPdf({ text: extractedPdf.text, fileName });
  } catch (error) {
    if (error instanceof NubankStatementPdfParserError) {
      return handleNubankPdfParseError(error, buildPdfParseDiagnostic(error.code, extractedPdf, fileName));
    }

    throw error;
  }
}

function resolveStatementSelection(accounts: Account[], request: ParseRequest) {
  return resolveImportDocumentSelection({
    accounts,
    context: request.context,
    defaultAccountId: request.defaultAccountId,
    documentType: "statement",
  });
}

async function buildStatementMetadata(input: {
  userId: string;
  accountId: string;
  account?: Account;
  metadata: StatementMetadata;
}): Promise<StatementMetadata> {
  const classification = await classifyNubankStatementPeriod({
    userId: input.userId,
    accountId: input.accountId,
    periodStart: input.metadata.periodStart,
    periodEnd: input.metadata.periodEnd,
  });

  return {
    ...input.metadata,
    accountName: input.account?.name,
    balanceWillBeUpdated: classification.balanceWillBeUpdated,
    balanceUpdateEligibility: classification.balanceUpdateEligibility,
    warningReason: classification.warningReason,
    blockReason: classification.blockReason,
  };
}

function getSelectedAccount(accounts: readonly Account[], accountId: string) {
  return accounts.find((account) => account.id === accountId);
}

function getBalanceDifference(account: Account | undefined, metadata: StatementMetadata) {
  return account ? metadata.closingBalanceCents - account.balance : undefined;
}

type PdfParseDiagnostic = {
  type: "nubank-pdf-parse";
  errorCode: string;
  fileName?: string;
  pageCount: number;
  textPreview: string;
  dateCandidates: string[];
  balanceCandidates: string[];
  moneyLineCandidates: string[];
};

function buildPdfParseDiagnostic(
  errorCode: string,
  extractedPdf: Awaited<ReturnType<typeof extractPdfText>>,
  fileName?: string,
): PdfParseDiagnostic | undefined {
  if (process.env.NODE_ENV === "production") return undefined;

  const lines = normalizeDiagnosticLines(extractedPdf.text);

  return {
    type: "nubank-pdf-parse",
    errorCode,
    fileName,
    pageCount: extractedPdf.pageCount,
    textPreview: lines.join("\n").slice(0, 20_000),
    dateCandidates: getDiagnosticMatches(lines, /\b\d{1,2}\s+(?:DE\s+)?[A-ZÀ-ÜÇ]{3,12}(?:\s+DE)?\s+\d{4}\b/i, 20),
    balanceCandidates: getDiagnosticMatches(lines, /saldo|balan[cç]o|total/i, 30),
    moneyLineCandidates: getDiagnosticMatches(lines, /(?:R\$\s*)?[+-]?\s*\d{1,3}(?:\.\d{3})*,\d{2}/, 40),
  };
}

function normalizeDiagnosticLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);
}

function getDiagnosticMatches(lines: readonly string[], pattern: RegExp, limit: number) {
  return lines.filter((line) => pattern.test(line)).slice(0, limit);
}

function handleNubankPdfParseError(error: unknown, diagnostic?: PdfParseDiagnostic) {
  if (error instanceof PdfExtractorError || error instanceof NubankStatementPdfParserError) {
    return NextResponse.json({ error: error.message, diagnostic }, { status: 400 });
  }

  if (error instanceof ImportDocumentSelectionError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  throw error;
}

function handleOfxParseError(error: unknown) {
  if (error instanceof OfxParserError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (error instanceof ImportDocumentSelectionError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  throw error;
}
