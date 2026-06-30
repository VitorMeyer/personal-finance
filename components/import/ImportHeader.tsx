"use client";

import { useFinancialContext } from "@/components/financial-context-provider";

export function ImportHeader() {
  const { context } = useFinancialContext();
  const label = context === "business" ? "Empresa" : "Pessoal";

  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">Importações · {label}</h1>
      <p className="text-sm text-muted-foreground">Importe faturas e extratos por contexto, revise e confirme antes de salvar.</p>
    </div>
  );
}
