import type { EnrichedRow, ImportDocumentMode, ImportSource, StatementMetadata } from "@/types/import";

type ConfirmImportRequestInput = {
  rows: EnrichedRow[];
  source: ImportSource;
  fileName: string;
  documentType: ImportDocumentMode;
  statementMetadata?: StatementMetadata;
  updateAccountBalance?: boolean;
};

export const buildConfirmImportRequest = ({
  rows,
  source,
  fileName,
  documentType,
  statementMetadata,
  updateAccountBalance,
}: ConfirmImportRequestInput) => ({
  rows,
  source,
  fileName,
  documentType,
  statementMetadata,
  updateAccountBalance,
});
