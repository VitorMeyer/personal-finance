"use client";

import { Building2, Check, ChevronLeft, ChevronRight, CreditCard, FileText, Lock, ReceiptText, Upload, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FILE_LIMITS, PDF_MAX_SIZE_LABEL, TEXT_LIMITS } from "@/lib/validations/limits";
import type { Account, FinanceContext } from "@/types/finance";
import type { ImportDocumentMode } from "@/types/import";

type ImportDocumentType = ImportDocumentMode;
type ImportFileFormat = "csv" | "pdf" | "ofx";
type SetupStep = "account" | "document" | "file";

const CSV_TEXT_MAX_SIZE_LABEL = "5 MB";
const WIZARD_STEPS: { id: SetupStep; label: string }[] = [
  { id: "account", label: "Conta" },
  { id: "document", label: "Tipo" },
  { id: "file", label: "Arquivo" },
];

type FileUploadStepProps = {
  accounts: Account[];
  context: FinanceContext;
  onParse: (
    content: string,
    fileName: string,
    params: {
      defaultAccountId?: string;
      documentType: ImportDocumentType;
      creditCardAccountId?: string;
      source?: "nubank-pdf" | "ofx";
      fileType?: string;
      password?: string;
    },
  ) => void | Promise<void>;
  isLoading: boolean;
};

export function FileUploadStep({ accounts, context, onParse, isLoading }: FileUploadStepProps) {
  const [setupStep, setSetupStep] = useState<SetupStep>("account");
  const [fileFormat, setFileFormat] = useState<ImportFileFormat>("csv");
  const [documentType, setDocumentType] = useState<ImportDocumentType>("statement");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [creditCardAccountId, setCreditCardAccountId] = useState("");
  const [fileName, setFileName] = useState("");
  const [pdfPassword, setPdfPassword] = useState("");
  const [fileError, setFileError] = useState("");

  const statementAccounts = useMemo(
    () => accounts.filter(isSelectableStatementAccount(context)),
    [accounts, context],
  );
  const creditCardAccounts = useMemo(
    () => accounts.filter(isSelectableCreditCard(context, selectedAccountId)),
    [accounts, context, selectedAccountId],
  );

  const selectedAccount = statementAccounts.find((account) => account.id === selectedAccountId);
  const selectedCard = creditCardAccounts.find((account) => account.id === creditCardAccountId);
  const isInvoice = documentType === "credit_card_invoice";
  const canSelectFile = documentType === "statement" ? Boolean(selectedAccount) : Boolean(selectedCard);
  const canGoNext = getCanGoNext(setupStep, selectedAccountId, documentType, creditCardAccountId, creditCardAccounts.length);

  const handleAccountSelect = (accountId: string) => {
    setSelectedAccountId(accountId);
    setCreditCardAccountId("");
    setFileError("");
  };

  const handleDocumentTypeSelect = (nextType: ImportDocumentType) => {
    setDocumentType(nextType);
    setCreditCardAccountId("");
    setFileError("");
    if (nextType === "credit_card_invoice" && (fileFormat === "pdf" || fileFormat === "ofx")) {
      setFileFormat("csv");
      setPdfPassword("");
    }
  };

  const handleFileFormatSelect = (value: ImportFileFormat) => {
    if ((value === "pdf" || value === "ofx") && isInvoice) return;
    setFileFormat(value);
    setFileError("");
    if (value === "pdf" || value === "ofx") {
      setDocumentType("statement");
      setCreditCardAccountId("");
    } else {
      setPdfPassword("");
    }
  };

  const parseSelectedFile = async (file: File, content: string, isPdf: boolean, isOfx: boolean) => {
    await onParse(content, file.name, {
      defaultAccountId: documentType === "statement" ? selectedAccountId || undefined : undefined,
      documentType,
      creditCardAccountId: isInvoice ? creditCardAccountId || undefined : undefined,
      source: isPdf ? "nubank-pdf" : isOfx ? "ofx" : undefined,
      fileType: file.type || undefined,
      password: isPdf ? pdfPassword || undefined : undefined,
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileError("");
    const validationError = validateImportFile(file, fileFormat);
    if (validationError) {
      setFileName(file.name);
      setFileError(validationError);
      event.target.value = "";
      return;
    }

    const isPdf = fileFormat === "pdf";
    const isOfx = fileFormat === "ofx";
    if (isPdf && documentType !== "statement") {
      setFileError("Extrato PDF Nubank só pode ser importado como extrato, nunca como fatura.");
      event.target.value = "";
      return;
    }

    if (isOfx && documentType !== "statement") {
      setFileError("OFX só pode ser importado como extrato, nunca como fatura.");
      event.target.value = "";
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onerror = () => {
      setFileError("Não foi possível ler o arquivo selecionado.");
      event.target.value = "";
    };
    reader.onload = async (readerEvent) => {
      try {
        await parseSelectedFile(file, readerEvent.target?.result as string, isPdf, isOfx);
      } finally {
        if (isPdf) setPdfPassword("");
        event.target.value = "";
      }
    };

    if (isPdf) {
      reader.readAsDataURL(file);
      return;
    }

    reader.readAsText(file);
  };

  return (
    <Card className="mx-auto w-full max-w-3xl overflow-hidden">
      <CardHeader>
        <CardTitle>Nova importação</CardTitle>
        <CardDescription>
          Escolha conta, tipo de documento e arquivo. Preview será gerado antes de salvar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <WizardProgress currentStep={setupStep} />

        {setupStep === "account" && (
          <AccountStep
            accounts={statementAccounts}
            selectedAccountId={selectedAccountId}
            onSelect={handleAccountSelect}
          />
        )}

        {setupStep === "document" && (
          <DocumentStep
            accountName={selectedAccount?.name}
            cards={creditCardAccounts}
            selectedCardId={creditCardAccountId}
            documentType={documentType}
            onDocumentTypeSelect={handleDocumentTypeSelect}
            onCardSelect={setCreditCardAccountId}
          />
        )}

        {setupStep === "file" && (
          <FileStep
            documentType={documentType}
            fileFormat={fileFormat}
            pdfPassword={pdfPassword}
            fileName={fileName}
            fileError={fileError}
            isLoading={isLoading}
            canSelectFile={canSelectFile}
            targetName={isInvoice ? selectedCard?.name : selectedAccount?.name}
            onFileFormatSelect={handleFileFormatSelect}
            onPasswordChange={setPdfPassword}
            onFileChange={handleFileChange}
          />
        )}

        <WizardFooter
          currentStep={setupStep}
          canGoNext={canGoNext}
          onBack={() => setSetupStep(getPreviousStep(setupStep))}
          onNext={() => setSetupStep(getNextStep(setupStep))}
        />
      </CardContent>
    </Card>
  );
}

function WizardProgress({ currentStep }: { currentStep: SetupStep }) {
  const currentIndex = WIZARD_STEPS.findIndex((step) => step.id === currentStep);

  return (
    <div className="rounded-lg border bg-muted/20 p-3 sm:p-4">
      <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-0">
        {WIZARD_STEPS.map((step, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "active" : "pending";

          return (
            <div key={step.id} className="flex min-w-0 flex-col items-center gap-2 sm:flex-1 sm:flex-row sm:last:flex-none">
              <div className="flex min-w-0 flex-col items-center gap-1 sm:flex-row sm:gap-2">
                <div className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-medium transition-colors sm:size-7",
                  state === "done" && "border-primary bg-primary/10 text-primary",
                  state === "active" && "border-primary bg-primary text-primary-foreground",
                  state === "pending" && "border-border bg-background text-muted-foreground",
                )}>
                  {state === "done" ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
                </div>
                <span className={cn(
                  "max-w-full truncate text-center text-xs font-medium sm:text-left sm:text-sm",
                  state === "active" ? "text-foreground" : "text-muted-foreground",
                )}>
                  {step.label}
                </span>
              </div>
              {index < WIZARD_STEPS.length - 1 && (
                <div className={cn("hidden h-px flex-1 bg-border sm:mx-3 sm:block", index < currentIndex && "bg-primary/60")} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AccountStep({ accounts, selectedAccountId, onSelect }: {
  accounts: Account[];
  selectedAccountId: string;
  onSelect: (accountId: string) => void;
}) {
  return (
    <section className="space-y-4">
      <StepIntro title="Qual conta você quer importar?" description="Mostrando apenas contas do contexto atual. Cartões aparecem no próximo passo." />
      {accounts.length === 0 ? (
        <Alert variant="destructive">
          <AlertTitle>Nenhuma conta disponível</AlertTitle>
          <AlertDescription>Cadastre uma conta corrente, poupança ou dinheiro antes de importar.</AlertDescription>
        </Alert>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <AccountOptionCard
              key={account.id}
              account={account}
              isSelected={selectedAccountId === account.id}
              onSelect={() => onSelect(account.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function DocumentStep({ accountName, cards, selectedCardId, documentType, onDocumentTypeSelect, onCardSelect }: {
  accountName?: string;
  cards: Account[];
  selectedCardId: string;
  documentType: ImportDocumentType;
  onDocumentTypeSelect: (documentType: ImportDocumentType) => void;
  onCardSelect: (cardId: string) => void;
}) {
  const isInvoice = documentType === "credit_card_invoice";

  return (
    <section className="space-y-4">
      <StepIntro title="O que você quer importar?" description={`Conta selecionada: ${accountName ?? "—"}.`} />
      <div className="grid gap-3 sm:grid-cols-2">
        <DocumentOptionCard
          icon={<FileText className="size-5" aria-hidden="true" />}
          title="Extrato"
          description="Movimentações da conta"
          selected={documentType === "statement"}
          onSelect={() => onDocumentTypeSelect("statement")}
        />
        <DocumentOptionCard
          icon={<ReceiptText className="size-5" aria-hidden="true" />}
          title="Fatura"
          description="Compras de cartão vinculado"
          selected={isInvoice}
          onSelect={() => onDocumentTypeSelect("credit_card_invoice")}
        />
      </div>

      {isInvoice && (
        <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
          <div className="space-y-1">
            <h3 className="text-sm font-medium">Qual cartão?</h3>
            <p className="text-xs text-muted-foreground">Mostrando apenas cartões vinculados à conta escolhida.</p>
          </div>
          {cards.length === 0 ? (
            <Alert>
              <CreditCard className="size-4" aria-hidden="true" />
              <AlertTitle>Nenhum cartão vinculado</AlertTitle>
              <AlertDescription>Escolha outra conta ou vincule um cartão a esta conta para importar fatura.</AlertDescription>
            </Alert>
          ) : (
            <div className="flex flex-wrap gap-2">
              {cards.map((card) => (
                <Button
                  key={card.id}
                  type="button"
                  variant={selectedCardId === card.id ? "default" : "outline"}
                  size="sm"
                  className="h-auto min-h-10 rounded-full px-4 py-2"
                  onClick={() => onCardSelect(card.id)}
                >
                  {card.name}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function FileStep({ documentType, fileFormat, pdfPassword, fileName, fileError, isLoading, canSelectFile, targetName, onFileFormatSelect, onPasswordChange, onFileChange }: {
  documentType: ImportDocumentType;
  fileFormat: ImportFileFormat;
  pdfPassword: string;
  fileName: string;
  fileError: string;
  isLoading: boolean;
  canSelectFile: boolean;
  targetName?: string;
  onFileFormatSelect: (format: ImportFileFormat) => void;
  onPasswordChange: (password: string) => void;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const isInvoice = documentType === "credit_card_invoice";

  return (
    <section className="space-y-4">
      <StepIntro title="Envie o arquivo" description={`Destino: ${targetName ?? "—"}. Preview será gerado automaticamente.`} />
      <div className="grid gap-2 sm:flex sm:flex-wrap">
        <Button type="button" variant={fileFormat === "csv" ? "default" : "outline"} size="sm" onClick={() => onFileFormatSelect("csv")}>
          CSV ou TXT
        </Button>
        <Button
          type="button"
          variant={fileFormat === "pdf" ? "default" : "outline"}
          size="sm"
            disabled={isInvoice}
          onClick={() => onFileFormatSelect("pdf")}
        >
          PDF Nubank
        </Button>
        <Button
          type="button"
          variant={fileFormat === "ofx" ? "default" : "outline"}
          size="sm"
          disabled={isInvoice}
          onClick={() => onFileFormatSelect("ofx")}
        >
          OFX
        </Button>
      </div>

      {isInvoice && <p className="text-xs text-muted-foreground">Faturas aceitam CSV/TXT. PDF Nubank e OFX são importados como extrato.</p>}

      {fileFormat === "pdf" && (
        <label className="space-y-2 text-sm font-medium">
          Senha do PDF (opcional)
          <Input
            type="password"
            value={pdfPassword}
            maxLength={TEXT_LIMITS.PASSWORD_MAX_LENGTH}
            onChange={(event) => onPasswordChange(event.target.value)}
            placeholder="Informe apenas se o PDF tiver senha"
            autoComplete="off"
            disabled={isLoading}
          />
          <span className="block text-xs text-muted-foreground">Senha usada só para processar este arquivo e limpa após leitura.</span>
        </label>
      )}

      <label className={cn(
        "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground transition-colors hover:bg-muted/60",
        (!canSelectFile || isLoading) && "cursor-not-allowed opacity-60 hover:bg-muted/40",
      )}>
        <Upload className="size-8" aria-hidden="true" />
        <span className="font-medium text-foreground">Selecionar arquivo</span>
        <span>Arraste aqui ou clique para escolher.</span>
        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant="outline">CSV</Badge>
          <Badge variant="outline">TXT</Badge>
          <Badge variant={isInvoice ? "secondary" : "outline"}>PDF</Badge>
          <Badge variant={isInvoice ? "secondary" : "outline"}>OFX</Badge>
        </div>
        <Input
          className="sr-only"
          type="file"
          accept={getFileAccept(fileFormat)}
          onChange={onFileChange}
          disabled={isLoading || !canSelectFile}
        />
      </label>

      <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
        <Lock className="size-3" aria-hidden="true" />
        CSV/TXT/OFX até {CSV_TEXT_MAX_SIZE_LABEL} · PDF até {PDF_MAX_SIZE_LABEL}
      </p>
      {!canSelectFile && <p className="text-sm text-destructive">Complete seleção anterior antes de importar.</p>}
      {fileError && <p className="text-sm text-destructive" role="alert">{fileError}</p>}
      {fileName && <p className="text-sm text-muted-foreground">Arquivo selecionado: {fileName}</p>}
      {isLoading && <p className="text-sm text-muted-foreground">Processando arquivo...</p>}
    </section>
  );
}

function AccountOptionCard({ account, isSelected, onSelect }: { account: Account; isSelected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      className={cn(
        "flex min-h-24 w-full items-center gap-3 rounded-lg border bg-card p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isSelected && "border-primary bg-primary/5",
      )}
      onClick={onSelect}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        {renderAccountIcon(account.type)}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block truncate text-sm font-medium text-foreground">{account.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{account.institution ?? account.currency}</span>
        <Badge variant="outline">{getAccountTypeLabel(account.type)}</Badge>
      </span>
      <span className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full border",
        isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border",
      )}>
        {isSelected && <Check className="size-3" aria-hidden="true" />}
      </span>
    </button>
  );
}

function DocumentOptionCard({ icon, title, description, selected, onSelect }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex min-h-24 items-center gap-3 rounded-lg border bg-card p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        selected && "border-primary bg-primary/5",
      )}
      onClick={onSelect}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        {icon}
      </span>
      <span className="flex-1">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <span className={cn("size-4 rounded-full border", selected && "border-primary bg-primary")} />
    </button>
  );
}

function StepIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function WizardFooter({ currentStep, canGoNext, onBack, onNext }: {
  currentStep: SetupStep;
  canGoNext: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const isFirst = currentStep === "account";
  const isLast = currentStep === "file";
  const currentIndex = WIZARD_STEPS.findIndex((step) => step.id === currentStep) + 1;

  return (
    <div className="grid gap-3 border-t pt-4 sm:flex sm:items-center sm:justify-between">
      <span className="text-center text-xs text-muted-foreground sm:order-2">Etapa {currentIndex} de {WIZARD_STEPS.length}</span>
      <div className="grid grid-cols-2 gap-2 sm:contents">
      <Button type="button" variant="outline" disabled={isFirst} className="sm:order-1" onClick={onBack}>
        <ChevronLeft className="size-4" aria-hidden="true" />
        Voltar
      </Button>
      <Button type="button" disabled={isLast || !canGoNext} className="sm:order-3" onClick={onNext}>
        Continuar
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
      </div>
    </div>
  );
}

function isSelectableStatementAccount(context: FinanceContext) {
  return (account: Account) =>
    account.context === context &&
    account.isActive !== false &&
    ["checking", "savings", "cash"].includes(account.type);
}

function isSelectableCreditCard(context: FinanceContext, paymentAccountId: string) {
  return (account: Account) =>
    account.context === context &&
    account.isActive !== false &&
    account.type === "credit_card" &&
    account.paymentAccountId === paymentAccountId;
}

function getCanGoNext(
  currentStep: SetupStep,
  accountId: string,
  documentType: ImportDocumentType,
  creditCardAccountId: string,
  cardCount: number,
) {
  if (currentStep === "account") return Boolean(accountId);
  if (currentStep === "document") {
    if (documentType === "statement") return true;
    return cardCount > 0 && Boolean(creditCardAccountId);
  }
  return false;
}

function getNextStep(currentStep: SetupStep) {
  if (currentStep === "account") return "document";
  return "file";
}

function getPreviousStep(currentStep: SetupStep) {
  if (currentStep === "file") return "document";
  return "account";
}

function renderAccountIcon(type: Account["type"]) {
  if (type === "cash") return <Wallet className="size-5" aria-hidden="true" />;
  return <Building2 className="size-5" aria-hidden="true" />;
}

function getAccountTypeLabel(type: Account["type"]) {
  const labels: Partial<Record<Account["type"], string>> = {
    checking: "Conta corrente",
    savings: "Poupança",
    cash: "Dinheiro",
  };

  return labels[type] ?? type;
}

function validateImportFile(file: File, fileFormat: ImportFileFormat) {
  if (file.name.length > TEXT_LIMITS.FILE_NAME_MAX_LENGTH) {
    return `Nome do arquivo deve ter no máximo ${TEXT_LIMITS.FILE_NAME_MAX_LENGTH} caracteres.`;
  }

  if (fileFormat === "pdf") return validatePdfFile(file);
  if (fileFormat === "ofx") return validateOfxFile(file);
  return validateTextFile(file);
}

function validatePdfFile(file: File) {
  const fileName = file.name.toLowerCase();
  const hasPdfExtension = fileName.endsWith(".pdf");
  const hasPdfType = file.type === "" || file.type === "application/pdf";

  if (!hasPdfExtension || !hasPdfType) {
    return "Selecione um arquivo PDF válido.";
  }

  if (file.size > FILE_LIMITS.PDF_MAX_BYTES) {
    return `PDF muito grande. Envie um arquivo com no máximo ${PDF_MAX_SIZE_LABEL}.`;
  }

  return "";
}

function validateTextFile(file: File) {
  const fileName = file.name.toLowerCase();
  const hasTextExtension = fileName.endsWith(".csv") || fileName.endsWith(".txt");
  const hasTextType = file.type === "" || ["text/csv", "text/plain", "application/vnd.ms-excel"].includes(file.type);

  if (!hasTextExtension || !hasTextType) {
    return "Selecione um arquivo CSV ou TXT válido.";
  }

  if (file.size > FILE_LIMITS.CSV_TEXT_MAX_BYTES) {
    return `Arquivo muito grande. Envie um CSV/TXT com no máximo ${CSV_TEXT_MAX_SIZE_LABEL}.`;
  }

  return "";
}

function validateOfxFile(file: File) {
  const fileName = file.name.toLowerCase();
  const hasOfxExtension = fileName.endsWith(".ofx");
  const hasOfxType = file.type === "" || ["application/x-ofx", "text/plain", "application/octet-stream"].includes(file.type);

  if (!hasOfxExtension || !hasOfxType) {
    return "Selecione um arquivo OFX válido.";
  }

  if (file.size > FILE_LIMITS.CSV_TEXT_MAX_BYTES) {
    return `Arquivo muito grande. Envie um OFX com no máximo ${CSV_TEXT_MAX_SIZE_LABEL}.`;
  }

  return "";
}

function getFileAccept(fileFormat: ImportFileFormat) {
  if (fileFormat === "pdf") return ".pdf,application/pdf";
  if (fileFormat === "ofx") return ".ofx,application/x-ofx,text/plain";
  return ".csv,.txt,text/csv,text/plain";
}
