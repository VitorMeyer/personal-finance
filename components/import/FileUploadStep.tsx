"use client";

import { Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Account, FinanceContext } from "@/types/finance";
import type { ImportSource } from "@/types/import";

type ImportDocumentType = "invoice" | "statement";

type FileUploadStepProps = {
  accounts: Account[];
  context: FinanceContext;
  onParse: (
    content: string,
    source: ImportSource,
    fileName: string,
    defaultAccountId?: string,
  ) => void;
  isLoading: boolean;
};

const sources: { value: ImportSource; label: string }[] = [
  { value: "nubank-csv", label: "Nubank" },
  { value: "inter-csv", label: "Inter" },
  { value: "generic-csv", label: "Outro / CSV genérico" },
];

export function FileUploadStep({ accounts, context, onParse, isLoading }: FileUploadStepProps) {
  const [source, setSource] = useState<ImportSource>("nubank-csv");
  const [documentType, setDocumentType] = useState<ImportDocumentType>("statement");
  const [defaultAccountId, setDefaultAccountId] = useState("");
  const [fileName, setFileName] = useState("");
  const contextAccounts = useMemo(
    () => accounts.filter((account) => account.context === context).filter((account) => documentType === "invoice" ? account.type === "credit_card" : account.type !== "credit_card"),
    [accounts, context, documentType],
  );
  const selectedAccountId = contextAccounts.some((account) => account.id === defaultAccountId)
    ? defaultAccountId
    : contextAccounts[0]?.id ?? "";
  const accountLabel = documentType === "invoice" ? "Cartão" : "Conta";

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      onParse(
        readerEvent.target?.result as string,
        source,
        file.name,
        selectedAccountId || undefined,
      );
    };
    reader.readAsText(file);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nova importação</CardTitle>
        <CardDescription>Escolha a conta, o tipo de documento, a origem e envie um CSV para pré-visualizar.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-2 text-sm font-medium">
            {accountLabel}
            <Select value={selectedAccountId} onValueChange={setDefaultAccountId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={accountLabel} />
              </SelectTrigger>
              <SelectContent>
                {contextAccounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="space-y-2 text-sm font-medium">
            Tipo
            <Select value={documentType} onValueChange={(value) => setDocumentType(value as ImportDocumentType)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="statement">Extrato</SelectItem>
                <SelectItem value="invoice">Fatura</SelectItem>
              </SelectContent>
            </Select>
          </label>

          <label className="space-y-2 text-sm font-medium">
            Origem
            <Select value={source} onValueChange={(value) => setSource(value as ImportSource)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Origem" />
              </SelectTrigger>
              <SelectContent>
                {sources.map((item) => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </div>

        <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground hover:bg-muted/60">
          <Upload className="size-8" aria-hidden="true" />
          <span className="font-medium text-foreground">Selecionar arquivo CSV</span>
          <span>O preview será gerado automaticamente após a seleção.</span>
          <Input className="sr-only" type="file" accept=".csv,.txt" onChange={handleFileChange} disabled={isLoading || !selectedAccountId} />
        </label>

        {!selectedAccountId && <p className="text-sm text-destructive">Cadastre ou selecione um {accountLabel.toLowerCase()} antes de importar.</p>}
        {fileName && <p className="text-sm text-muted-foreground">Arquivo selecionado: {fileName}</p>}
        {isLoading && <p className="text-sm text-muted-foreground">Processando arquivo...</p>}
      </CardContent>
    </Card>
  );
}
