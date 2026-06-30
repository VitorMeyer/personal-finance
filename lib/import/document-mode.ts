import type { Account, FinanceContext } from "@/types/finance";
import type { ImportDocumentMode } from "@/types/import";

export class ImportDocumentSelectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportDocumentSelectionError";
  }
}

type ResolveImportDocumentSelectionInput = {
  accounts: readonly Account[];
  context: FinanceContext;
  defaultAccountId?: string;
  documentType?: ImportDocumentMode;
  creditCardAccountId?: string;
};

type ImportDocumentSelection = {
  documentType: ImportDocumentMode;
  accountId: string;
  creditCardAccount?: Account;
};

const statementAccountTypes = new Set<Account["type"]>(["checking", "savings", "cash"]);

export function resolveImportDocumentSelection({
  accounts,
  context,
  defaultAccountId,
  documentType = "statement",
  creditCardAccountId,
}: ResolveImportDocumentSelectionInput): ImportDocumentSelection {
  if (documentType === "credit_card_invoice") {
    const creditCardAccount = getContextAccount(accounts, context, creditCardAccountId);
    if (!creditCardAccountId || !creditCardAccount) {
      throw new ImportDocumentSelectionError("Selecione um cartão de crédito para importar a fatura");
    }
    if (creditCardAccount.type !== "credit_card") {
      throw new ImportDocumentSelectionError("Fatura deve ser importada em uma conta de cartão de crédito");
    }

    return { documentType, accountId: creditCardAccount.id, creditCardAccount };
  }

  const statementAccount = getContextAccount(accounts, context, defaultAccountId);
  if (!defaultAccountId || !statementAccount) {
    throw new ImportDocumentSelectionError("Selecione uma conta para importar o extrato");
  }
  if (!statementAccountTypes.has(statementAccount.type)) {
    throw new ImportDocumentSelectionError("Extrato deve ser importado em conta corrente, poupança ou dinheiro");
  }

  return { documentType, accountId: statementAccount.id };
}

function getContextAccount(
  accounts: readonly Account[],
  context: FinanceContext,
  accountId?: string,
) {
  return accounts.find((account) => account.id === accountId && account.context === context);
}
