"use client";

import { useMemo } from "react";
import { ArrowDownToLine, Info } from "lucide-react";
import type { BudgetMonthObligation } from "@/lib/budgets/types";
import { formatCurrency } from "@/components/dashboard/formatters";
import { getUrgency } from "@/lib/finance/obligations";
import type { Urgency } from "@/lib/finance/obligations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type MonthlyIncomeObligationsCardProps = {
  obligations: BudgetMonthObligation[];
  disabled?: boolean;
  isLoading?: boolean;
  onReceive: (obligation: BudgetMonthObligation) => Promise<void>;
};

const urgencyLabels: Record<Urgency, string> = {
  overdue: "Atrasada",
  critical: "Hoje",
  warning: "Em breve",
  safe: "Futura",
  paid: "Recebido",
  canceled: "Cancelado",
};

const urgencyVariants: Record<Urgency, "default" | "secondary" | "destructive" | "outline"> = {
  overdue: "destructive",
  critical: "destructive",
  warning: "secondary",
  safe: "outline",
  paid: "default",
  canceled: "outline",
};

const formatShortDate = (value: string) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
};

const getProjectionHelp = (obligation: BudgetMonthObligation) => (
  obligation.isVirtualProjection
    ? `Renda projetada da série ${obligation.sourceObligationId ?? "recorrente"}. Recebimento direto requer materialização futura.`
    : "Gerencie recorrência na tela de obrigações."
);

export function MonthlyIncomeObligationsCard({
  obligations,
  disabled = false,
  isLoading = false,
  onReceive,
}: MonthlyIncomeObligationsCardProps) {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  if (!obligations.length) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Nenhuma renda prevista para este mês. Clique em &quot;Nova fonte de renda&quot; para adicionar.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {obligations.map((obligation) => (
          <MobileIncomeObligationCard
            key={obligation.id}
            disabled={disabled || isLoading}
            obligation={obligation}
            today={today}
            onReceive={onReceive}
          />
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2 text-left font-medium text-muted-foreground">Fonte</th>
              <th className="py-2 text-right font-medium text-muted-foreground">Valor</th>
              <th className="py-2 text-right font-medium text-muted-foreground hidden sm:table-cell">
                Data esperada
              </th>
              <th className="py-2 text-center font-medium text-muted-foreground">Status</th>
              <th className="py-2 text-center font-medium text-muted-foreground hidden lg:table-cell">
                Recorrência
              </th>
              <th className="py-2 text-right font-medium text-muted-foreground">Ação</th>
            </tr>
          </thead>
          <tbody>
            {obligations.map((obligation) => {
              const urgency = getUrgency(obligation, today);
              const isPending = obligation.status === "pending";

              return (
                <tr key={obligation.id} className="border-b border-border last:border-0">
                  <td className="py-3 pr-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">{obligation.title}</span>
                        {obligation.isVirtualProjection ? <Badge variant="secondary">Projetado</Badge> : null}
                      </div>
                      {obligation.isVirtualProjection ? (
                        <p className="text-xs text-muted-foreground">
                          Série: {obligation.sourceObligationId ?? "recorrente"}
                        </p>
                      ) : null}
                    </div>
                  </td>
                  <td className="py-3 text-right tabular-nums font-semibold text-primary">
                    + {formatCurrency(obligation.amount)}
                  </td>
                  <td className="py-3 text-right tabular-nums text-muted-foreground hidden sm:table-cell">
                    {formatShortDate(obligation.dueDate)}
                  </td>
                  <td className="py-3 text-center">
                    <Badge variant={urgencyVariants[urgency]}>
                      {urgencyLabels[urgency]}
                    </Badge>
                  </td>
                  <td className="py-3 text-center hidden lg:table-cell">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex cursor-help items-center gap-1 text-xs text-muted-foreground">
                          <Info className="size-3.5" aria-hidden="true" />
                          {obligation.isVirtualProjection ? "Projetado" : "Gerenciar"}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top">
                        {getProjectionHelp(obligation)}
                      </TooltipContent>
                    </Tooltip>
                  </td>
                  <td className="py-3 text-right">
                    {isPending && obligation.isVirtualProjection ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button disabled size="sm" variant="outline">
                            <ArrowDownToLine className="size-3.5" aria-hidden="true" />
                            <span className="ml-1.5">Receber</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                          Materialização de ocorrência projetada requer migration futura.
                        </TooltipContent>
                      </Tooltip>
                    ) : isPending ? (
                      <Button
                        disabled={disabled || isLoading}
                        size="sm"
                        variant="outline"
                        onClick={() => onReceive(obligation)}
                      >
                        <ArrowDownToLine className="size-3.5" aria-hidden="true" />
                        <span className="ml-1.5">Receber</span>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MobileIncomeObligationCard({
  disabled,
  obligation,
  today,
  onReceive,
}: {
  disabled: boolean;
  obligation: BudgetMonthObligation;
  today: string;
  onReceive: MonthlyIncomeObligationsCardProps["onReceive"];
}) {
  const urgency = getUrgency(obligation, today);
  const isPending = obligation.status === "pending";

  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {obligation.title}
            </h3>
            <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">
              {formatShortDate(obligation.dueDate)}
            </p>
            {obligation.isVirtualProjection ? (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">Projetado</Badge>
                <span className="text-xs text-muted-foreground">
                  Série: {obligation.sourceObligationId ?? "recorrente"}
                </span>
              </div>
            ) : null}
          </div>
          <Badge variant={urgencyVariants[urgency]}>
            {urgencyLabels[urgency]}
          </Badge>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold tabular-nums text-primary">
            + {formatCurrency(obligation.amount)}
          </span>
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex cursor-help items-center gap-1 text-xs text-muted-foreground">
                  <Info className="size-3.5" aria-hidden="true" />
                  {obligation.isVirtualProjection ? "Projetado" : "Recorrência"}
                </span>
              </TooltipTrigger>
              <TooltipContent side="top">
                {getProjectionHelp(obligation)}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {isPending && obligation.isVirtualProjection ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button className="w-full" disabled size="sm" variant="outline">
                <ArrowDownToLine className="size-3.5" aria-hidden="true" />
                <span className="ml-1.5">Receber</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              Materialização de ocorrência projetada requer migration futura.
            </TooltipContent>
          </Tooltip>
        ) : isPending ? (
          <Button
            className="w-full"
            disabled={disabled}
            size="sm"
            variant="outline"
            onClick={() => onReceive(obligation)}
          >
            <ArrowDownToLine className="size-3.5" aria-hidden="true" />
            <span className="ml-1.5">Receber</span>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
