import { useMemo, useState } from "react";
import type { BudgetPlanIncomeSource, BudgetPlanResult } from "@/lib/budgets/types";
import type { Category, Recurrence } from "@/types/finance";
import { Pencil, Trash2 } from "lucide-react";
import { buildIncomeBudgetRow, type IncomeBudgetRow } from "@/lib/budgets/calculations";
import { formatCurrency } from "@/components/dashboard/formatters";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type IncomeBudgetTableProps = {
  plan: BudgetPlanResult;
  year: number;
  month: number;
  disabled?: boolean;
  onChangePlannedAmount: (categoryId: string, plannedAmount: number) => Promise<void>;
  onToggleRecurrence: (categoryId: string, plannedAmount: number, recurrence: Recurrence | null) => Promise<void>;
  onEditCategory?: (category: Category) => void;
  onDeleteCategory?: (category: Category) => void;
};

const statusConfig: Record<IncomeBudgetRow["status"], { label: string; variant: "default" | "secondary" | "outline" }> = {
  pending: { label: "Pendente", variant: "outline" },
  partial: { label: "Parcial", variant: "secondary" },
  received: { label: "Recebido", variant: "default" },
};
const PAGE_SIZE = 10;

const isProjectedIncomeBudget = (budget: BudgetPlanIncomeSource["budget"]) => Boolean(budget && "isRecurringProjection" in budget);

const createMonthlyRecurrence = (year: number, month: number): Recurrence => ({
  frequency: "monthly",
  interval: 1,
  startsAt: `${year}-${String(month).padStart(2, "0")}-01`,
});

export function IncomeBudgetTable({ plan, year, month, disabled = false, onChangePlannedAmount, onToggleRecurrence, onEditCategory, onDeleteCategory }: IncomeBudgetTableProps) {
  const rows = useMemo(
    () => plan.incomeSources.map((item) => ({
      source: item,
      row: buildIncomeBudgetRow(item.category, item.budget ?? undefined, item.receivedAmount),
    })),
    [plan.incomeSources],
  );
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visibleRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!rows.length) {
    return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhuma categoria de renda cadastrada para este contexto.</div>;
  }

  return (
    <div className="space-y-3">
    <div className="overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Fonte</TableHead>
          <TableHead className="text-right">Planejado</TableHead>
          <TableHead className="text-right">Recebido</TableHead>
          <TableHead className="text-right">Falta entrar</TableHead>
          <TableHead>Progresso</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Recorrente</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {visibleRows.map(({ row, source }) => {
          const category = source.category;
          const isProjected = isProjectedIncomeBudget(source.budget);
          const isRecurring = Boolean(source.budget?.recurrence);
          if (!category) return null;
          return <TableRow key={row.id}>
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">{row.icon}</span>
                <span className="font-medium">{row.name}</span>
              </div>
            </TableCell>
            <TableCell className="min-w-36 text-right">
              <MoneyInput key={`${row.id}-${row.plannedAmount}`} ariaLabel="Renda planejada em reais" disabled={disabled} value={row.plannedAmount} onCommit={(value) => onChangePlannedAmount(row.id, value)} />
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums text-primary">{formatCurrency(row.receivedAmount)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{formatCurrency(Math.max(0, row.remainingAmount))}</TableCell>
            <TableCell className="min-w-32"><ProgressBar value={row.progress} /></TableCell>
            <TableCell><StatusBadge status={row.status} /></TableCell>
            <TableCell className="min-w-52">
              <div className="flex flex-col gap-2">
                <label htmlFor={`recurring-${row.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2 text-sm">
                  <span>
                    <span className="block font-medium">Recorrente</span>
                    <span className="block text-xs text-muted-foreground">Previsão mensal, não lançamento real.</span>
                  </span>
                  <input
                    id={`recurring-${row.id}`}
                    type="checkbox"
                    role="switch"
                    checked={isRecurring}
                    disabled={disabled || isProjected}
                    className="h-5 w-10 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-60"
                    onChange={(event) => onToggleRecurrence(
                      row.id,
                      row.plannedAmount,
                      event.target.checked ? createMonthlyRecurrence(year, month) : null,
                    )}
                  />
                </label>
                {isRecurring ? <Badge variant="secondary">{isProjected ? "Recorrente herdada" : "Recorrente"}</Badge> : null}
              </div>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button disabled={disabled} size="icon-sm" variant="ghost" onClick={() => onEditCategory?.(category)}><Pencil className="size-4" /><span className="sr-only">Editar fonte</span></Button>
                <Button disabled={disabled} size="icon-sm" variant="ghost" onClick={() => onDeleteCategory?.(category)}><Trash2 className="size-4" /><span className="sr-only">Excluir fonte</span></Button>
              </div>
            </TableCell>
          </TableRow>
        })}
      </TableBody>
    </Table>
    </div>
    {rows.length > PAGE_SIZE ? <TablePagination page={page} pageCount={pageCount} onPageChange={setPage} /> : null}
    </div>
  );
}

function TablePagination({ page, pageCount, onPageChange }: { page: number; pageCount: number; onPageChange: (page: number) => void }) {
  return (
    <div className="flex items-center justify-end gap-3 text-sm text-muted-foreground">
      <span>Página {page} de {pageCount}</span>
      <Button disabled={page <= 1} variant="outline" onClick={() => onPageChange(page - 1)}>Anterior</Button>
      <Button disabled={page >= pageCount} variant="outline" onClick={() => onPageChange(page + 1)}>Próxima</Button>
    </div>
  );
}

function StatusBadge({ status }: { status: IncomeBudgetRow["status"] }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
