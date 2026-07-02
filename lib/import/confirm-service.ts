import {
  classifyNubankStatementPeriod,
  createImportBatch,
  createTransaction,
  getCategoryById,
  getCreditCardBillById,
  getAccountById,
  getTagById,
  updateAccountBalance,
} from "../db/data-access.ts";
import {
  getTransactionIdsForInstallmentPlans,
  getOrCreateBillForDate,
  recalculateBillsForTransactions,
  reconcileImportedInstallment,
} from "../finance/credit-card-pipeline.ts";
import type { Account } from "@/types/finance";
import type {
  EnrichedRow,
  ImportDocumentMode,
  ImportSource,
  StatementBalanceUpdateEligibility,
  StatementMetadata,
} from "@/types/import";

type ConfirmImportInput = {
  userId: string;
  documentType: ImportDocumentMode;
  source: ImportSource;
  fileName: string;
  rows: EnrichedRow[];
  statementMetadata?: StatementMetadata;
  updateAccountBalance?: boolean;
};

type ConfirmImportResult = {
  batchId: string;
  importedCount: number;
  skippedPaymentCount?: number;
  balanceUpdated?: boolean;
  previousBalanceCents?: number;
  closingBalanceCents?: number;
  balanceStatus?: StatementBalanceUpdateEligibility;
};

type BalanceUpdateResult = {
  metadata?: StatementMetadata & {
    balanceUpdateResult: "updated" | "skipped";
    balanceUpdateReason: string;
  };
  balanceUpdated: boolean;
  previousBalanceCents?: number;
  closingBalanceCents?: number;
  balanceStatus?: StatementBalanceUpdateEligibility;
};

type ImportBatchInput = Pick<ConfirmImportInput, "userId" | "source" | "fileName" | "rows" | "statementMetadata">;

export class ImportOwnershipError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportOwnershipError";
  }
}

const isInvoicePaymentRow = (row: EnrichedRow) => row.rowKind === "invoice_payment";

const isInvoiceInstallmentRow = (row: EnrichedRow) => row.rowKind === "invoice_installment";

const billableInvoiceKinds = new Set<EnrichedRow["rowKind"]>([
  "invoice_purchase",
  "invoice_installment",
  "invoice_refund",
  "invoice_fee",
]);

const shouldLinkInvoiceBill = (row: EnrichedRow) => Boolean(row.rowKind && billableInvoiceKinds.has(row.rowKind));

export async function confirmImport(input: ConfirmImportInput): Promise<ConfirmImportResult> {
  await assertImportRowsOwnership(input.userId, input.rows);

  return input.documentType === "credit_card_invoice"
    ? confirmCreditCardInvoiceImport(input)
    : confirmStatementImport(input);
}

async function assertImportRowsOwnership(userId: string, rows: readonly EnrichedRow[]) {
  for (const row of rows) {
    if (row.accountId && !(await getAccountById(userId, row.accountId))) {
      throw new ImportOwnershipError("Conta não encontrada");
    }

    if (row.categoryId && !(await getCategoryById(userId, row.categoryId))) {
      throw new ImportOwnershipError("Categoria não encontrada");
    }

    if (row.creditCardBillId && !(await getCreditCardBillById(userId, row.creditCardBillId))) {
      throw new ImportOwnershipError("Fatura não encontrada");
    }

    for (const tagId of row.tagIds ?? []) {
      if (!(await getTagById(userId, tagId))) {
        throw new ImportOwnershipError("Tag não encontrada");
      }
    }
  }
}

async function createBatch({ userId, source, fileName, rows, statementMetadata }: ImportBatchInput) {
  return createImportBatch(userId, {
    fileName,
    source,
    rowCount: rows.length,
    statementMetadata,
  });
}

async function confirmStatementImport(input: ConfirmImportInput): Promise<ConfirmImportResult> {
  const balanceResult = await resolveStatementBalanceUpdate(input);
  const batchId = await createBatch({ ...input, statementMetadata: balanceResult.metadata ?? input.statementMetadata });
  const importedTransactionIds: string[] = [];

  for (const row of input.rows) {
    const transaction = await createTransaction(input.userId, {
      title: row.description,
      description: row.notes,
      category: row.categoryName ?? row.description,
      categoryId: row.categoryId,
      amount: row.amount,
      type: row.type,
      date: row.date,
      context: row.context,
      accountId: row.accountId,
      tagIds: row.tagIds,
      importBatchId: batchId,
      importSource: input.source,
      installmentJson: row.installment ? JSON.stringify(row.installment) : undefined,
    });
    importedTransactionIds.push(transaction.id);
  }

  if (balanceResult.balanceUpdated && input.statementMetadata) {
    const accountId = getStatementAccountId(input.rows);
    if (accountId) await updateAccountBalance(input.userId, accountId, input.statementMetadata.closingBalanceCents);
  }

  return {
    batchId,
    importedCount: importedTransactionIds.length,
    balanceUpdated: balanceResult.balanceUpdated,
    previousBalanceCents: balanceResult.previousBalanceCents,
    closingBalanceCents: balanceResult.closingBalanceCents,
    balanceStatus: balanceResult.balanceStatus,
  };
}

async function resolveStatementBalanceUpdate(input: ConfirmImportInput): Promise<BalanceUpdateResult> {
  if (!input.statementMetadata) return { balanceUpdated: false };

  const accountId = getStatementAccountId(input.rows);
  const baseMetadata = input.statementMetadata;
  const closingBalanceCents = baseMetadata.closingBalanceCents;

  if (!accountId) {
    return buildSkippedBalanceResult(baseMetadata, "out_of_order", "missing_account", closingBalanceCents);
  }

  const account = await getAccountById(input.userId, accountId);
  if (!account) return buildSkippedBalanceResult(baseMetadata, "out_of_order", "account_not_found", closingBalanceCents);

  const classification = await classifyNubankStatementPeriod({
    userId: input.userId,
    accountId,
    periodStart: baseMetadata.periodStart,
    periodEnd: baseMetadata.periodEnd,
  });
  const balanceStatus = classification.balanceUpdateEligibility;
  const canUpdateBalance = Boolean(input.updateAccountBalance) && classification.balanceWillBeUpdated;

  return {
    metadata: {
      ...baseMetadata,
      balanceWillBeUpdated: canUpdateBalance,
      balanceUpdateEligibility: balanceStatus,
      warningReason: classification.warningReason,
      blockReason: classification.blockReason,
      balanceUpdateResult: canUpdateBalance ? "updated" : "skipped",
      balanceUpdateReason: canUpdateBalance ? "current_statement" : getBalanceSkipReason(balanceStatus),
    },
    balanceUpdated: canUpdateBalance,
    previousBalanceCents: account.balance,
    closingBalanceCents,
    balanceStatus,
  };
}

function buildSkippedBalanceResult(
  metadata: StatementMetadata,
  balanceStatus: StatementBalanceUpdateEligibility,
  reason: string,
  closingBalanceCents: number,
): BalanceUpdateResult {
  return {
    metadata: {
      ...metadata,
      balanceWillBeUpdated: false,
      balanceUpdateEligibility: balanceStatus,
      blockReason: reason,
      balanceUpdateResult: "skipped",
      balanceUpdateReason: reason,
    },
    balanceUpdated: false,
    closingBalanceCents,
    balanceStatus,
  };
}

function getStatementAccountId(rows: readonly EnrichedRow[]) {
  const accountIds = new Set(rows.map((row) => row.accountId).filter((id): id is string => Boolean(id)));
  return accountIds.size === 1 ? Array.from(accountIds)[0] : null;
}

function getBalanceSkipReason(balanceStatus: StatementBalanceUpdateEligibility) {
  if (balanceStatus === "current") return "user_opted_out";
  return `${balanceStatus}_statement`;
}

async function confirmCreditCardInvoiceImport(input: ConfirmImportInput): Promise<ConfirmImportResult> {
  const importableRows = input.rows.filter((row) => !isInvoicePaymentRow(row));
  const skippedPaymentCount = input.rows.length - importableRows.length;
  const batchId = await createBatch({ ...input, rows: importableRows });
  const accountCache = createAccountCache(input.userId);
  const importedTransactionIds: string[] = [];
  const affectedInstallmentPlanIds = new Set<string>();

  for (const row of importableRows) {
    const account = row.accountId ? await accountCache.get(row.accountId) : null;
    if (account?.type !== "credit_card") continue;

    const linkedBill = shouldLinkInvoiceBill(row) && !row.creditCardBillId
      ? await getOrCreateBillForDate(input.userId, row.accountId!, row.date)
      : null;
    const isInstallment = isInvoiceInstallmentRow(row) && row.type === "expense" && row.installment?.total;

    if (isInstallment && row.accountId && row.categoryId && row.installment) {
      const transaction = await reconcileImportedInstallment({
        userId: input.userId,
        accountId: row.accountId,
        categoryId: row.categoryId,
        description: row.description,
        amount: row.amount,
        date: row.date,
        installmentCount: row.installment.total,
        installmentNumber: row.installment.current,
        context: row.context,
        importSource: input.source,
        importGroupId: row.installment.groupId,
        importBatchId: batchId,
        creditCardBillId: row.creditCardBillId ?? linkedBill?.id,
      });
      importedTransactionIds.push(transaction.id);
      if (transaction.installmentPlanId) affectedInstallmentPlanIds.add(transaction.installmentPlanId);
      continue;
    }

    if (isInvoiceInstallmentRow(row)) {
      throw new Error("Parcela de fatura exige conta, categoria e metadados de parcelamento válidos");
    }

    const transaction = await createTransaction(input.userId, {
      title: row.description,
      description: row.notes,
      category: row.categoryName ?? row.description,
      categoryId: row.categoryId,
      amount: row.amount,
      type: row.type,
      date: row.date,
      context: row.context,
      accountId: row.accountId,
      creditCardBillId: row.creditCardBillId ?? linkedBill?.id,
      tagIds: row.tagIds,
      importBatchId: batchId,
      importSource: input.source,
      installmentJson: row.installment ? JSON.stringify(row.installment) : undefined,
    });
    importedTransactionIds.push(transaction.id);
  }

  const installmentTransactionIds = await getTransactionIdsForInstallmentPlans(
    input.userId,
    Array.from(affectedInstallmentPlanIds),
  );
  await recalculateBillsForTransactions(input.userId, Array.from(new Set([
    ...importedTransactionIds,
    ...installmentTransactionIds,
  ])));

  return { batchId, importedCount: importedTransactionIds.length, skippedPaymentCount };
}

function createAccountCache(userId: string) {
  const accountCache = new Map<string, Account | null>();

  return {
    async get(accountId: string) {
      if (!accountCache.has(accountId)) accountCache.set(accountId, await getAccountById(userId, accountId));
      return accountCache.get(accountId) ?? null;
    },
  };
}
