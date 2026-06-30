"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export type PdfParseDiagnostic = {
  type: "nubank-pdf-parse";
  errorCode: string;
  fileName?: string;
  pageCount: number;
  textPreview: string;
  dateCandidates: string[];
  balanceCandidates: string[];
  moneyLineCandidates: string[];
};

type PdfParseDiagnosticSheetProps = {
  diagnostic?: PdfParseDiagnostic;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function PdfParseDiagnosticSheet({ diagnostic, open, onOpenChange }: PdfParseDiagnosticSheetProps) {
  const [copyStatus, setCopyStatus] = useState("");
  const copyText = useMemo(() => (diagnostic ? formatDiagnostic(diagnostic) : ""), [diagnostic]);

  const handleCopy = async () => {
    if (!copyText) return;

    await navigator.clipboard.writeText(copyText);
    setCopyStatus("Diagnóstico copiado.");
  };

  if (!diagnostic) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>Diagnóstico do PDF Nubank</SheetTitle>
          <SheetDescription>
            Texto extraído em memória para ajustar o parser. Não inclui senha e não é salvo no banco.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-6 pb-6">
          <div className="grid gap-2 rounded-md border bg-muted/30 p-3 text-sm">
            <DiagnosticRow label="Arquivo" value={diagnostic.fileName ?? "Sem nome"} />
            <DiagnosticRow label="Erro" value={diagnostic.errorCode} />
            <DiagnosticRow label="Páginas" value={String(diagnostic.pageCount)} />
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" onClick={handleCopy}>Copiar diagnóstico</Button>
            {copyStatus && <span className="text-sm text-muted-foreground">{copyStatus}</span>}
          </div>

          <DiagnosticList title="Candidatos de data/período" items={diagnostic.dateCandidates} />
          <DiagnosticList title="Candidatos de saldo/total" items={diagnostic.balanceCandidates} />
          <DiagnosticList title="Linhas com valores" items={diagnostic.moneyLineCandidates} />

          <section className="space-y-2">
            <h3 className="text-sm font-medium">Texto extraído</h3>
            <pre className="max-h-[50vh] overflow-auto rounded-md border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
              {diagnostic.textPreview}
            </pre>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function DiagnosticRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function DiagnosticList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <pre className="max-h-48 overflow-auto rounded-md border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
        {items.length > 0 ? items.join("\n") : "Nenhum candidato encontrado."}
      </pre>
    </section>
  );
}

function formatDiagnostic(diagnostic: PdfParseDiagnostic) {
  return [
    "# Diagnóstico PDF Nubank",
    `Arquivo: ${diagnostic.fileName ?? "Sem nome"}`,
    `Erro: ${diagnostic.errorCode}`,
    `Páginas: ${diagnostic.pageCount}`,
    "",
    "## Candidatos de data/período",
    diagnostic.dateCandidates.join("\n") || "Nenhum candidato encontrado.",
    "",
    "## Candidatos de saldo/total",
    diagnostic.balanceCandidates.join("\n") || "Nenhum candidato encontrado.",
    "",
    "## Linhas com valores",
    diagnostic.moneyLineCandidates.join("\n") || "Nenhum candidato encontrado.",
    "",
    "## Texto extraído",
    diagnostic.textPreview,
  ].join("\n");
}
