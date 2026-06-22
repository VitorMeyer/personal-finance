import { useMemo, useState } from "react";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import type { Category } from "@/types/finance";
import { buildCategoryBudgetRow, type BudgetUsageStatus } from "@/lib/budgets/calculations";
import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency } from "@/components/dashboard/formatters";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type SpendingBudgetTableProps = {
  plan: BudgetPlanResult;
  disabled?: boolean;
  onChangePlannedAmount: (categoryId: string, plannedAmount: number) => Promise<void>;
  onEditCategory?: (category: Category) => void;
  onDeleteCategory?: (category: Category) => void;
};

const statusConfig: Record<BudgetUsageStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  on_track: { label: "No ritmo", variant: "secondary" },
  warning: { label: "Atenção", variant: "outline" },
  completed: { label: "Completo", variant: "default" },
  exceeded: { label: "Excedido", variant: "destructive" },
};
const PAGE_SIZE = 10;

export function SpendingBudgetTable({ plan, disabled = false, onChangePlannedAmount, onEditCategory, onDeleteCategory }: SpendingBudgetTableProps) {
  const rows = useMemo(
    () => plan.categories.map((item) => buildCategoryBudgetRow(item.category, item.budget ?? undefined, item.spentAmount)),
    [plan.categories],
  );
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visibleRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!rows.length) {
    return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhuma categoria de despesa cadastrada para este contexto.</div>;
  }

  return (
    <div className="space-y-3">
    <div className="overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Categoria</TableHead>
          <TableHead className="text-right">Planejado</TableHead>
          <TableHead className="text-right">Gasto</TableHead>
          <TableHead className="text-right">Restante</TableHead>
          <TableHead>Progresso</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {visibleRows.map((row) => {
          const category = plan.categories.find((item) => item.category.id === row.id)?.category;
          if (!category) return null;
          return (
          <TableRow key={row.id} className={row.status === "exceeded" ? "bg-destructive/5" : undefined}>
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">{row.icon}</span>
                <span className="font-medium">{row.name}</span>
              </div>
            </TableCell>
            <TableCell className="min-w-36 text-right">
              <MoneyInput key={`${row.id}-${row.plannedAmount}`} ariaLabel="Valor planejado em reais" disabled={disabled} value={row.plannedAmount} onCommit={(value) => onChangePlannedAmount(row.id, value)} />
            </TableCell>
            <TableCell className={`text-right font-medium tabular-nums ${row.status === "exceeded" ? "text-destructive" : "text-foreground"}`}>{formatCurrency(row.spentAmount)}</TableCell>
            <TableCell className={`text-right font-medium tabular-nums ${row.remainingAmount < 0 ? "text-destructive" : "text-foreground"}`}>
              {formatCurrency(row.remainingAmount)}
            </TableCell>
            <TableCell className="min-w-32">
              <ProgressBar value={row.progress} status={row.status} />
            </TableCell>
            <TableCell>
              <div className="flex flex-col gap-1">
                <BudgetStatusBadge status={row.status} />
                {row.status === "exceeded" ? <span className="text-xs text-destructive">Precisa ajustar</span> : null}
              </div>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button disabled={disabled} size="icon-sm" variant="ghost" onClick={() => onEditCategory?.(category)}><Pencil className="size-4" /><span className="sr-only">Editar categoria</span></Button>
                <Button disabled={disabled} size="icon-sm" variant="ghost" onClick={() => onDeleteCategory?.(category)}><Trash2 className="size-4" /><span className="sr-only">Excluir categoria</span></Button>
              </div>
            </TableCell>
          </TableRow>
        );})}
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

function BudgetStatusBadge({ status }: { status: BudgetUsageStatus }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
