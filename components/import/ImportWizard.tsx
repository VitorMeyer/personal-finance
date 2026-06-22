"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFinancialContext } from "@/components/financial-context-provider";
import { apiFetch } from "@/lib/api-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { EnrichedRow, ImportSource } from "@/types/import";
import type { Account, Category, Tag, Transaction } from "@/types/finance";
import { getDuplicateReason, getImportReviewMessage } from "@/lib/import/normalizer";
import { FileUploadStep } from "./FileUploadStep";
import { PreviewStep } from "./PreviewStep";
import { ConfirmStep } from "./ConfirmStep";

type ImportWizardProps = {
  accounts: Account[];
  categories: Category[];
  importedTransactions: Transaction[];
  tags: Tag[];
};

type WizardStep = "upload" | "preview" | "confirm";

export function ImportWizard({ accounts, categories, importedTransactions, tags }: ImportWizardProps) {
  const router = useRouter();
  const { context } = useFinancialContext();
  const [step, setStep] = useState<WizardStep>("upload");
  const [source, setSource] = useState<ImportSource>("nubank-csv");
  const [fileName, setFileName] = useState("");
  const [defaultAccountId, setDefaultAccountId] = useState<string | undefined>();
  const [rows, setRows] = useState<EnrichedRow[]>([]);
  const [availableCategories, setAvailableCategories] = useState(categories);
  const [availableTags, setAvailableTags] = useState(tags);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleParse = async (
    fileContent: string,
    selectedSource: ImportSource,
    name: string,
    selectedAccountId?: string,
  ) => {
    setError("");
    setIsLoading(true);
    setSource(selectedSource);
    setFileName(name);
    setDefaultAccountId(selectedAccountId);

    try {
      const response = await apiFetch("/api/import/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: selectedSource,
          content: fileContent,
          defaultAccountId: selectedAccountId,
          context,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Erro ao processar arquivo");
      }

      const data = await response.json();
      setRows(data.rows);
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
        body: JSON.stringify({ rows, source, fileName }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error ?? "Erro ao importar transações");
      }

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
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Erro na importação</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {step === "upload" && (
        <div className="space-y-4">
          <Alert>
            <AlertTitle>Contexto da importação: {context === "business" ? "Empresa" : "Pessoal"}</AlertTitle>
            <AlertDescription>Os lançamentos importados serão vinculados ao contexto ativo no header.</AlertDescription>
          </Alert>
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
          onViewTransactions={() => router.push("/transactions")}
          onImportMore={() => {
            setRows([]);
            setStep("upload");
          }}
        />
      )}
    </div>
  );
}
