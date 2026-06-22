import { useMemo, useState } from "react";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import type { Category } from "@/types/finance";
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
  disabled?: boolean;
  onChangePlannedAmount: (categoryId: string, plannedAmount: number) => Promise<void>;
  onEditCategory?: (category: Category) => void;
  onDeleteCategory?: (category: Category) => void;
};

const statusConfig: Record<IncomeBudgetRow["status"], { label: string; variant: "default" | "secondary" | "outline" }> = {
  pending: { label: "Pendente", variant: "outline" },
  partial: { label: "Parcial", variant: "secondary" },
  received: { label: "Recebido", variant: "default" },
};
const PAGE_SIZE = 10;

export function IncomeBudgetTable({ plan, disabled = false, onChangePlannedAmount, onEditCategory, onDeleteCategory }: IncomeBudgetTableProps) {
  const rows = useMemo(
    () => plan.incomeSources.map((item) => buildIncomeBudgetRow(item.category, item.budget ?? undefined, item.receivedAmount)),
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
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {visibleRows.map((row) => {
          const category = plan.incomeSources.find((item) => item.category.id === row.id)?.category;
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
