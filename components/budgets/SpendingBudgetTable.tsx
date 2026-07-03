import { useMemo, useState } from "react";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import type { Category } from "@/types/finance";
import { buildCategoryBudgetRow, type BudgetUsageStatus, type CategoryBudgetRow } from "@/lib/budgets/calculations";
import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency } from "@/components/dashboard/formatters";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    () => plan.categories.map((item) => buildCategoryBudgetRow(
      item.category,
      item.budget ?? undefined,
      item.spentAmount,
      item.committedAmount ?? 0,
      item.projectedAmount ?? 0,
      item.realisticRemainingAmount,
    )),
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
    <MobileSpendingBudgetList
      disabled={disabled}
      plan={plan}
      rows={visibleRows}
      onChangePlannedAmount={onChangePlannedAmount}
      onDeleteCategory={onDeleteCategory}
      onEditCategory={onEditCategory}
    />
    <div className="hidden overflow-x-auto md:block">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Categoria</TableHead>
          <TableHead className="text-right">Planejado</TableHead>
          <TableHead className="text-right">Realizado</TableHead>
          <TableHead className="text-right">Comprometido</TableHead>
          <TableHead className="text-right">Projetado futuro</TableHead>
          <TableHead className="text-right">Diferença realista</TableHead>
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
            <TableRow key={row.id} className={row.realisticRemainingAmount < 0 ? "bg-destructive/5" : undefined}>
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
            <TableCell className="text-right font-medium tabular-nums text-foreground">{formatCurrency(row.committedAmount)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums text-muted-foreground">{formatCurrency(row.projectedAmount)}</TableCell>
            <TableCell className={`text-right font-medium tabular-nums ${row.realisticRemainingAmount < 0 ? "text-destructive" : "text-foreground"}`}>
              {formatCurrency(row.realisticRemainingAmount)}
            </TableCell>
            <TableCell className="min-w-32">
              <ProgressBar value={row.progress} status={row.status} />
            </TableCell>
            <TableCell>
              <div className="flex flex-col gap-1">
                <BudgetStatusBadge status={row.status} />
                {row.realisticRemainingAmount < 0 ? <span className="text-xs text-destructive">Ajuste necessário</span> : null}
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

function MobileSpendingBudgetList({
  disabled,
  plan,
  rows,
  onChangePlannedAmount,
  onEditCategory,
  onDeleteCategory,
}: {
  disabled: boolean;
  plan: BudgetPlanResult;
  rows: CategoryBudgetRow[];
  onChangePlannedAmount: SpendingBudgetTableProps["onChangePlannedAmount"];
  onEditCategory?: SpendingBudgetTableProps["onEditCategory"];
  onDeleteCategory?: SpendingBudgetTableProps["onDeleteCategory"];
}) {
  return (
    <div className="space-y-3 md:hidden">
      {rows.map((row) => {
        const category = plan.categories.find((item) => item.category.id === row.id)?.category;
        if (!category) return null;

        return (
          <MobileSpendingBudgetCard
            key={row.id}
            category={category}
            disabled={disabled}
            row={row}
            onChangePlannedAmount={onChangePlannedAmount}
            onDeleteCategory={onDeleteCategory}
            onEditCategory={onEditCategory}
          />
        );
      })}
    </div>
  );
}

function MobileSpendingBudgetCard({
  category,
  disabled,
  row,
  onChangePlannedAmount,
  onEditCategory,
  onDeleteCategory,
}: {
  category: Category;
  disabled: boolean;
  row: CategoryBudgetRow;
  onChangePlannedAmount: SpendingBudgetTableProps["onChangePlannedAmount"];
  onEditCategory?: SpendingBudgetTableProps["onEditCategory"];
  onDeleteCategory?: SpendingBudgetTableProps["onDeleteCategory"];
}) {
  return (
    <Card className={row.realisticRemainingAmount < 0 ? "bg-destructive/5" : undefined} size="sm">
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">{row.icon}</span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-foreground">{row.name}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <BudgetStatusBadge status={row.status} />
              {row.realisticRemainingAmount < 0 ? <span className="text-xs text-destructive">Ajuste necessário</span> : null}
            </div>
          </div>
        </div>

        <div className="grid gap-3 text-sm">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground" htmlFor={`mobile-spending-${row.id}`}>
              Planejado
            </label>
            <MoneyInput
              id={`mobile-spending-${row.id}`}
              key={`mobile-${row.id}-${row.plannedAmount}`}
              ariaLabel="Valor planejado em reais"
              className="ml-0 w-full"
              disabled={disabled}
              value={row.plannedAmount}
              onCommit={(value) => onChangePlannedAmount(row.id, value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <MoneySummary
              label="Realizado"
              tone={row.status === "exceeded" ? "negative" : "default"}
              value={formatCurrency(row.spentAmount)}
            />
            <MoneySummary
              label="Comprometido"
              value={formatCurrency(row.committedAmount)}
            />
            <MoneySummary
              label="Projetado futuro"
              value={formatCurrency(row.projectedAmount)}
            />
            <MoneySummary
              label="Diferença realista"
              tone={row.realisticRemainingAmount < 0 ? "negative" : "default"}
              value={formatCurrency(row.realisticRemainingAmount)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Progresso</span>
            <span className="tabular-nums">{Math.round(row.progress)}%</span>
          </div>
          <ProgressBar value={row.progress} status={row.status} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button disabled={disabled} variant="outline" onClick={() => onEditCategory?.(category)}>
            <Pencil className="size-4" />
            Editar
          </Button>
          <Button disabled={disabled} variant="ghost" onClick={() => onDeleteCategory?.(category)}>
            <Trash2 className="size-4" />
            Excluir
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MoneySummary({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "negative" }) {
  return (
    <div className="rounded-md border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 font-medium tabular-nums ${tone === "negative" ? "text-destructive" : "text-foreground"}`}>{value}</p>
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
