"use client";

import { useMemo, useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import type { BudgetMonthObligation } from "@/lib/budgets/types";
import { formatCurrency } from "@/components/dashboard/formatters";
import { getUrgency, sortByUrgency } from "@/lib/finance/obligations";
import type { Urgency } from "@/lib/finance/obligations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Info } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type MonthlyObligationsTableProps = {
  obligations: BudgetMonthObligation[];
  receivableObligations: BudgetMonthObligation[];
  disabled?: boolean;
  isLoading?: boolean;
  onReceive: (obligation: BudgetMonthObligation) => Promise<void>;
};

type FilterValue = "all" | "payable" | "receivable" | "overdue" | "pending" | "paid";

const filterLabels: Record<FilterValue, string> = {
  all: "Todas",
  payable: "A pagar",
  receivable: "A receber",
  overdue: "Atrasadas",
  pending: "Pendentes",
  paid: "Pagas",
};

const urgencyLabels: Record<Urgency, string> = {
  overdue: "Atrasada",
  critical: "Hoje",
  warning: "Em breve",
  safe: "Futura",
  paid: "Pago",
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

const typeLabels: Record<string, string> = {
  payable: "A pagar",
  receivable: "A receber",
};

const getProjectionHelp = (obligation: BudgetMonthObligation) => (
  obligation.isVirtualProjection
    ? `Ocorrência projetada da série ${obligation.sourceObligationId ?? "recorrente"}. Materialização para pagamento fica em tarefa futura.`
    : "Gerencie recorrência na tela de obrigações."
);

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

const PAGE_SIZE = 10;

export function MonthlyObligationsTable({
  obligations,
  receivableObligations,
  disabled = false,
  isLoading = false,
  onReceive,
}: MonthlyObligationsTableProps) {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [filter, setFilter] = useState<FilterValue>("all");
  const [page, setPage] = useState(1);

  const allObligations = useMemo(
    () => [...obligations, ...receivableObligations],
    [obligations, receivableObligations],
  );

  const sorted = useMemo(
    () => sortByUrgency(allObligations, today),
    [allObligations, today],
  );

  const filtered = useMemo(() => {
    switch (filter) {
      case "payable":
        return sorted.filter((o) => o.type === "payable");
      case "receivable":
        return sorted.filter((o) => o.type === "receivable");
      case "overdue":
        return sorted.filter((o) => getUrgency(o, today) === "overdue");
      case "pending":
        return sorted.filter((o) => o.status === "pending");
      case "paid":
        return sorted.filter((o) => o.status === "paid");
      default:
        return sorted;
    }
  }, [sorted, filter, today]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!allObligations.length) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Nenhuma obrigação cadastrada para este mês.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs value={filter} onValueChange={(value) => { setFilter(value as FilterValue); setPage(1); }}>
        <TabsList className="w-full overflow-x-auto">
          {(Object.keys(filterLabels) as FilterValue[]).map((key) => (
            <TabsTrigger key={key} value={key}>
              {filterLabels[key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {visible.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nenhuma obrigação encontrada para o filtro &quot;{filterLabels[filter]}&quot;.
          </div>
        ) : (
          visible.map((obligation) => (
            <MobileObligationCard
              key={obligation.id}
              disabled={disabled || isLoading}
              obligation={obligation}
              today={today}
              onReceive={onReceive}
            />
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead className="hidden sm:table-cell">Tipo</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Vencimento</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Recorrência</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                  Nenhuma obrigação encontrada para o filtro &quot;{filterLabels[filter]}&quot;.
                </TableCell>
              </TableRow>
            ) : (
              visible.map((obligation) => {
                const urgency = getUrgency(obligation, today);
                const isPending = obligation.status === "pending";
                const isReceivable = obligation.type === "receivable";
                const isPaid = obligation.status === "paid";

                return (
                  <TableRow key={obligation.id}>
                    <TableCell className="font-medium text-foreground">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{obligation.title}</span>
                          {obligation.isVirtualProjection ? <Badge variant="secondary">Projetado</Badge> : null}
                        </div>
                        {obligation.isVirtualProjection ? (
                          <p className="text-xs text-muted-foreground">
                            Série: {obligation.sourceObligationId ?? "recorrente"}
                          </p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline">{typeLabels[obligation.type]}</Badge>
                    </TableCell>
                    <TableCell
                      className={`text-right tabular-nums font-semibold ${
                        isReceivable ? "text-primary" : "text-destructive"
                      }`}
                    >
                      {isReceivable ? "+ " : "- "}
                      {formatCurrency(obligation.amount)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground hidden sm:table-cell">
                      {formatShortDate(obligation.dueDate)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={urgencyVariants[urgency]}>
                        {urgencyLabels[urgency]}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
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
                    </TableCell>
                    <TableCell className="text-right">
                      {isPending && isReceivable && obligation.isVirtualProjection ? (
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
                      ) : isPending && isReceivable ? (
                        <Button
                          disabled={disabled || isLoading}
                          size="sm"
                          variant="outline"
                          onClick={() => onReceive(obligation)}
                        >
                          <ArrowDownToLine className="size-3.5" aria-hidden="true" />
                          <span className="ml-1.5">Receber</span>
                        </Button>
                      ) : isPaid ? (
                        <span className="text-xs text-muted-foreground">
                          {isReceivable ? "Recebido" : "Pago"}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {filtered.length > PAGE_SIZE ? (
        <div className="flex items-center justify-end gap-3 text-sm text-muted-foreground">
          <span>
            Página {page} de {pageCount}
          </span>
          <Button disabled={page <= 1} variant="outline" onClick={() => setPage(page - 1)}>
            Anterior
          </Button>
          <Button disabled={page >= pageCount} variant="outline" onClick={() => setPage(page + 1)}>
            Próxima
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function MobileObligationCard({
  disabled,
  obligation,
  today,
  onReceive,
}: {
  disabled: boolean;
  obligation: BudgetMonthObligation;
  today: string;
  onReceive: MonthlyObligationsTableProps["onReceive"];
}) {
  const urgency = getUrgency(obligation, today);
  const isPending = obligation.status === "pending";
  const isReceivable = obligation.type === "receivable";

  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {obligation.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant="outline">{typeLabels[obligation.type]}</Badge>
              {obligation.isVirtualProjection ? <Badge variant="secondary">Projetado</Badge> : null}
              <span className="text-xs tabular-nums text-muted-foreground">
                {formatShortDate(obligation.dueDate)}
              </span>
            </div>
          </div>
          <Badge variant={urgencyVariants[urgency]}>
            {urgencyLabels[urgency]}
          </Badge>
        </div>

        <span
          className={`text-lg font-semibold tabular-nums ${
            isReceivable ? "text-primary" : "text-destructive"
          }`}
        >
          {isReceivable ? "+ " : "- "}
          {formatCurrency(obligation.amount)}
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

        {isPending && isReceivable && obligation.isVirtualProjection ? (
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
        ) : isPending && isReceivable ? (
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
