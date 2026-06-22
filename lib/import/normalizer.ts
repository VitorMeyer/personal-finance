import type { ParsedRow, EnrichedRow } from "@/types/import";
import type { Category, FinanceContext, Tag, Transaction } from "@/types/finance";
import { matchCategory, matchTags } from "./matcher.ts";

export function enrichRows(
  rows: ParsedRow[],
  categories: Category[],
  tags: Tag[],
  existingTransactions: Transaction[],
  context: FinanceContext,
  defaultAccountId?: string,
): EnrichedRow[] {
  return rows.map((row) => {
    const categoryId = matchCategory(row.description, categories);
    const category = categories.find((c) => c.id === categoryId);
    const tagIds = matchTags(row.description, tags);
    const duplicateReason = getDuplicateReason(row, existingTransactions);
    const reviewMessage = getImportReviewMessage(Boolean(duplicateReason), existingTransactions.length > 0);

    return {
      ...row,
      context,
      categoryId,
      categoryName: category?.name,
      tagIds,
      accountId: defaultAccountId,
      isDuplicate: Boolean(duplicateReason),
      duplicateReason,
      reviewMessage,
    };
  });
}

export function rowsToTransactions(
  rows: EnrichedRow[],
): Omit<Transaction, "id">[] {
  return rows.map((row) => ({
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
    installment: row.installment,
  }));
}

export function getDuplicateReason(
  row: ParsedRow,
  importedTransactions: Transaction[],
): string | undefined {
  const normalizedImported = normalizeImportedDescription(row.description);

  const duplicate = importedTransactions.find((transaction) => {
    const normalizedExisting = normalizeImportedDescription(transaction.title);

    return (
      transaction.date === row.date &&
      transaction.amount === row.amount &&
      normalizedExisting === normalizedImported
    );
  });

  return duplicate ? "Já cadastrada em importação anterior" : undefined;
}

export function getImportReviewMessage(isDuplicate: boolean, hasPreviousImports: boolean) {
  if (isDuplicate) {
    return "Esse lançamento já apareceu em uma importação anterior desta mesma fonte.";
  }

  if (!hasPreviousImports) {
    return "Primeira importação desta fonte: o lançamento será cadastrado normalmente.";
  }

  return "Lançamento novo em relação às importações anteriores: será cadastrado.";
}

function normalizeImportedDescription(description: string) {
  return description
    .toLowerCase()
    .replace(/(?:parcela\s*)?\d{1,2}\/\d{1,2}/gi, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
