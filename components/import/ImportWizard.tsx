"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFinancialContext } from "@/components/financial-context-provider";
import { apiFetch } from "@/lib/api-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { EnrichedRow, ImportDocumentMode, ImportSource, StatementMetadata } from "@/types/import";
import type { Account, Category, Tag, Transaction } from "@/types/finance";
import { buildConfirmImportRequest } from "@/lib/import/confirm-request";
import { getDuplicateReason, getImportReviewMessage } from "@/lib/import/normalizer";
import { FileUploadStep } from "./FileUploadStep";
import { PreviewStep } from "./PreviewStep";
import { ConfirmStep } from "./ConfirmStep";
import { PdfParseDiagnosticSheet, type PdfParseDiagnostic } from "./PdfParseDiagnosticSheet";

type ImportWizardProps = {
  accounts: Account[];
  categories: Category[];
  importedTransactions: Transaction[];
  tags: Tag[];
};

type WizardStep = "upload" | "preview" | "confirm";

type BalancePreview = {
  statementMetadata: StatementMetadata;
  currentAccountBalanceCents?: number;
  balanceDifferenceCents?: number;
};

type ConfirmResult = {
  balanceUpdated: boolean;
  previousBalanceCents?: number;
  closingBalanceCents?: number;
  balanceStatus?: StatementMetadata["balanceUpdateEligibility"];
};

export function ImportWizard({ accounts, categories, importedTransactions, tags }: ImportWizardProps) {
  const router = useRouter();
  const { context } = useFinancialContext();
  const [step, setStep] = useState<WizardStep>("upload");
  const [source, setSource] = useState<ImportSource>("nubank-csv");
  const [documentType, setDocumentType] = useState<ImportDocumentMode>("statement");
  const [fileName, setFileName] = useState("");
  const [defaultAccountId, setDefaultAccountId] = useState<string | undefined>();
  const [rows, setRows] = useState<EnrichedRow[]>([]);
  const [balancePreview, setBalancePreview] = useState<BalancePreview | undefined>();
  const [updateAccountBalance, setUpdateAccountBalance] = useState(false);
  const [confirmResult, setConfirmResult] = useState<ConfirmResult | undefined>();
  const [availableCategories, setAvailableCategories] = useState(categories);
  const [availableTags, setAvailableTags] = useState(tags);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [pdfDiagnostic, setPdfDiagnostic] = useState<PdfParseDiagnostic | undefined>();
  const [isPdfDiagnosticOpen, setIsPdfDiagnosticOpen] = useState(false);

  const handleParse = async (
    fileContent: string,
    name: string,
    params: {
      defaultAccountId?: string;
      documentType: ImportDocumentMode;
      creditCardAccountId?: string;
      source?: "nubank-pdf" | "ofx";
      fileType?: string;
      password?: string;
    },
  ) => {
    setError("");
    setPdfDiagnostic(undefined);
    setIsLoading(true);
    setFileName(name);
    setDefaultAccountId(params.defaultAccountId);
    setDocumentType(params.documentType);

    try {
      const response = await apiFetch("/api/import/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: fileContent,
          source: params.source,
          defaultAccountId: params.defaultAccountId,
          context,
          documentType: params.documentType,
          creditCardAccountId: params.creditCardAccountId,
          fileName: name,
          fileType: params.fileType,
          password: params.password,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        if (isPdfParseDiagnostic(data.diagnostic)) {
          setPdfDiagnostic(data.diagnostic);
          setIsPdfDiagnosticOpen(true);
        }
        throw new Error(data.error ?? "Erro ao processar arquivo");
      }

      const data = await response.json();
      if (isPdfParseDiagnostic(data.diagnostic)) {
        setPdfDiagnostic(data.diagnostic);
        setIsPdfDiagnosticOpen(true);
      }
      setSource(data.source ?? "generic-csv");
      setRows(data.rows);
      setBalancePreview(data.statementMetadata
        ? {
          statementMetadata: data.statementMetadata,
          currentAccountBalanceCents: data.currentAccountBalanceCents,
          balanceDifferenceCents: data.balanceDifferenceCents,
        }
        : undefined);
      setUpdateAccountBalance(Boolean(data.balanceWillBeUpdated));
      setConfirmResult(undefined);
      setStep("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar arquivo");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    setError("");
    setIsLoading(true);

    try {
      const response = await apiFetch("/api/import/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildConfirmImportRequest({
            rows,
            source,
            fileName,
            documentType,
            statementMetadata: balancePreview?.statementMetadata,
            updateAccountBalance,
          })),
        });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error ?? "Erro ao importar transações");
      }

      const data = await response.json();
      setConfirmResult({
        balanceUpdated: Boolean(data.balanceUpdated),
        previousBalanceCents: data.previousBalanceCents,
        closingBalanceCents: data.closingBalanceCents,
        balanceStatus: data.balanceStatus,
      });
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao importar transações");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRowUpdate = (index: number, updates: Partial<EnrichedRow>) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== index) {
          return row;
        }

        const nextRow = { ...row, ...updates };
        const duplicateReason = getDuplicateReason(
          nextRow,
          importedTransactions.filter((transaction) => transaction.importSource === source),
        );
        const sourceImportedTransactions = importedTransactions.filter(
          (transaction) => transaction.importSource === source,
        );

        return {
          ...nextRow,
          isDuplicate: Boolean(duplicateReason),
          duplicateReason,
          reviewMessage: getImportReviewMessage(
            Boolean(duplicateReason),
            sourceImportedTransactions.length > 0,
          ),
        };
      }),
    );
  };

  return (
    <div className="min-w-0 space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na importação</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <PdfParseDiagnosticSheet
        diagnostic={pdfDiagnostic}
        open={isPdfDiagnosticOpen}
        onOpenChange={setIsPdfDiagnosticOpen}
      />

      {step === "upload" && (
        <div className="min-w-0 space-y-4">
          <FileUploadStep accounts={accounts} context={context} onParse={handleParse} isLoading={isLoading} />
        </div>
      )}

      {step === "preview" && (
        <PreviewStep
          rows={rows}
          context={context}
          categories={availableCategories}
          defaultAccountName={accounts.find((account) => account.id === defaultAccountId)?.name}
          tags={availableTags}
          statementMetadata={balancePreview?.statementMetadata}
          currentAccountBalanceCents={balancePreview?.currentAccountBalanceCents}
          balanceDifferenceCents={balancePreview?.balanceDifferenceCents}
          updateAccountBalance={updateAccountBalance}
          onUpdateAccountBalanceChange={setUpdateAccountBalance}
          onRowUpdate={handleRowUpdate}
          onCategoryCreated={(category) => setAvailableCategories((current) => [...current, category])}
          onTagCreated={(tag) => setAvailableTags((current) => [...current, tag])}
          onConfirm={handleConfirm}
          onBack={() => setStep("upload")}
          isLoading={isLoading}
        />
      )}

      {step === "confirm" && (
        <ConfirmStep
          count={rows.length}
          balanceResult={confirmResult}
          onViewTransactions={() => router.push("/transactions")}
          onImportMore={() => {
            setRows([]);
            setBalancePreview(undefined);
            setUpdateAccountBalance(false);
            setConfirmResult(undefined);
            setStep("upload");
          }}
        />
      )}
    </div>
  );
}

function isPdfParseDiagnostic(value: unknown): value is PdfParseDiagnostic {
  if (typeof value !== "object" || value === null) return false;

  return "type" in value && value.type === "nubank-pdf-parse";
}
