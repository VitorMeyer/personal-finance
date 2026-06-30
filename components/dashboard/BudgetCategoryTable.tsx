"use client";

import type { CategoryBudgetRow } from "@/lib/budgets/calculations";
import { BudgetStatusBadge } from "@/components/dashboard/BudgetStatusBadge";
import { ProgressBar } from "@/components/dashboard/ProgressBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "./formatters";

type BudgetCategoryTableProps = {
  budgets: CategoryBudgetRow[];
};

export function BudgetCategoryTable({ budgets }: BudgetCategoryTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Orçamentos por categoria</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Ícone</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead className="text-right">Valor orçado</TableHead>
              <TableHead className="text-right">Real gasto</TableHead>
              <TableHead className="text-right">Resta pra gastar</TableHead>
              <TableHead>Progresso</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {budgets.length ? (
              budgets.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <span className="flex size-8 items-center justify-center rounded-md bg-muted">
                      {category.icon}
                    </span>
                  </TableCell>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(category.plannedAmount)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(category.spentAmount)}
                  </TableCell>
                  <TableCell
                    className={`text-right tabular-nums ${category.remainingAmount < 0 ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {formatCurrency(category.remainingAmount)}
                  </TableCell>
                  <TableCell className="min-w-32">
                    <ProgressBar value={category.progress} status={category.status} />
                  </TableCell>
                  <TableCell>
                    <BudgetStatusBadge status={category.status} />
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Nenhum orçamento por categoria encontrado para o período.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
