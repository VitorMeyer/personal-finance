"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ObligationUrgencyBadge } from "@/components/obligations/ObligationUrgencyBadge";
import { formatCurrency } from "@/components/dashboard/formatters";
import { getUrgency, sortByUrgency } from "@/lib/finance/obligations";
import type { Urgency } from "@/lib/finance/obligations";
import type { Category, Obligation } from "@/types/finance";

const URGENT_URGENCIES: Set<Urgency> = new Set(["overdue", "critical", "warning"]);

const typeLabels: Record<Obligation["type"], string> = {
  payable: "A pagar",
  receivable: "A receber",
};

function formatDueDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function getCategoryName(
  categoryId: string | undefined,
  categories: Category[],
): string {
  if (!categoryId) return "—";
  const cat = categories.find((c) => c.id === categoryId);
  return cat?.name ?? "—";
}

type UrgentObligationsTableProps = {
  obligations: Obligation[];
  categories: Category[];
};

export function UrgentObligationsTable({
  obligations,
  categories,
}: UrgentObligationsTableProps) {
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const urgent = useMemo(() => {
    const filtered = obligations.filter(
      (o) => URGENT_URGENCIES.has(getUrgency(o, today)),
    );
    return sortByUrgency(filtered, today);
  }, [obligations, today]);

  if (urgent.length === 0) {
    return (
      <section aria-label="Obrigações urgentes">
        <h2 className="text-lg font-semibold">Obrigações urgentes</h2>
        <div className="mt-3 rounded-lg border border-dashed p-6 text-center">
          <p className="text-sm font-medium">
            Nenhuma obrigação urgente no momento.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Suas obrigações estão em dia ou nenhuma vence nos próximos dias.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Obrigações urgentes">
      <h2 className="text-lg font-semibold">Obrigações urgentes</h2>

      {/* Desktop table */}
      <div className="mt-3 hidden rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-28">Status</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead className="w-24">Tipo</TableHead>
              <TableHead className="w-28 text-right">Valor</TableHead>
              <TableHead className="w-28">Vencimento</TableHead>
              <TableHead className="w-36">Categoria</TableHead>
              <TableHead className="w-20"><span className="sr-only">Ações</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {urgent.map((obligation) => (
              <TableRow key={obligation.id}>
                <TableCell>
                  <ObligationUrgencyBadge
                    obligation={obligation}
                    today={today}
                    showIcon
                    showLabel
                  />
                </TableCell>
                <TableCell className="max-w-48 truncate font-medium">
                  {obligation.title}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {typeLabels[obligation.type]}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(obligation.amount)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {formatDueDate(obligation.dueDate)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {getCategoryName(obligation.categoryId, categories)}
                </TableCell>
                <TableCell>
                  <Button asChild size="sm" variant="outline">
                    <Link
                      href="/obligations"
                      aria-label={`Ver obrigação ${obligation.title}`}
                    >
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">Ver</span>
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile card list */}
      <div className="mt-3 space-y-3 md:hidden">
        {urgent.map((obligation) => (
          <div
            key={obligation.id}
            className="rounded-lg border bg-card p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <ObligationUrgencyBadge
                obligation={obligation}
                today={today}
                showIcon
                showLabel
              />
              <Button asChild size="sm" variant="outline">
                <Link
                  href="/obligations"
                  aria-label={`Ver obrigação ${obligation.title}`}
                >
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">Ver</span>
                </Link>
              </Button>
            </div>
            <p className="text-sm font-medium truncate">{obligation.title}</p>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {typeLabels[obligation.type]}
              </span>
              <span className="tabular-nums font-semibold">
                {formatCurrency(obligation.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {getCategoryName(obligation.categoryId, categories)}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {formatDueDate(obligation.dueDate)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
