"use client";

import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/components/dashboard/formatters";
import type { StatementMetadata } from "@/types/import";

type BalanceResult = {
  balanceUpdated: boolean;
  previousBalanceCents?: number;
  closingBalanceCents?: number;
  balanceStatus?: StatementMetadata["balanceUpdateEligibility"];
};

type ConfirmStepProps = {
  count: number;
  balanceResult?: BalanceResult;
  onViewTransactions: () => void;
  onImportMore: () => void;
};

export function ConfirmStep({ count, balanceResult, onViewTransactions, onImportMore }: ConfirmStepProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-4 p-10 text-center">
        <CheckCircle2 className="size-12 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Importação concluída!</h2>
          <p className="mt-2 text-sm text-muted-foreground">{count} transações foram importadas com sucesso.</p>
        </div>
        {balanceResult?.closingBalanceCents !== undefined && (
          <div className="w-full max-w-md rounded-lg border bg-muted/30 p-3 text-left text-sm">
            <p className="font-medium text-foreground">
              {balanceResult.balanceUpdated ? "Saldo da conta atualizado" : "Saldo da conta não alterado"}
            </p>
            <p className="mt-1 text-muted-foreground">
              Status: {getBalanceStatusLabel(balanceResult.balanceStatus)}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <BalanceLine label="Saldo anterior" value={balanceResult.previousBalanceCents} />
              <BalanceLine label="Saldo final PDF" value={balanceResult.closingBalanceCents} />
            </div>
          </div>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onImportMore}>Importar mais</Button>
          <Button type="button" onClick={onViewTransactions}>Ver transações</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function BalanceLine({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-md bg-background/60 p-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold tabular-nums text-foreground">{value === undefined ? "—" : formatCurrency(value)}</p>
    </div>
  );
}

function getBalanceStatusLabel(status?: StatementMetadata["balanceUpdateEligibility"]) {
  if (!status) return "não aplicável";

  const labels = {
    current: "extrato atual",
    older: "extrato antigo",
    future: "extrato futuro",
    out_of_order: "extrato fora de ordem",
  } satisfies Record<StatementMetadata["balanceUpdateEligibility"], string>;

  return labels[status];
}
