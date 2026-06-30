"use client";
import type { Transaction } from "@/types/finance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "./formatters";

interface SummaryTablesProps {
  summary: { income: number; expenses: number; investments: number; debts: number };
  incomes: Transaction[];
  viewIncome: number;
  viewExpenses: number;
}

export function SummaryTables({ summary, incomes, viewIncome, viewExpenses }: SummaryTablesProps) {
  return (
    <section className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Resumo</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>Renda</TableCell>
                <TableCell className="text-right font-medium tabular-nums text-primary">{formatCurrency(viewIncome)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Despesas</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatCurrency(viewExpenses)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Investimento</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatCurrency(summary.investments)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Dívidas</TableCell>
                <TableCell className="text-right font-medium tabular-nums text-destructive">{formatCurrency(summary.debts)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Rendas</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fonte</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incomes.length ? incomes.map((income) => (
                <TableRow key={income.id}>
                  <TableCell className="font-medium">{income.title}</TableCell>
                  <TableCell className="text-muted-foreground">{income.category}</TableCell>
                  <TableCell className="text-muted-foreground">{income.date}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums text-primary">{formatCurrency(income.amount)}</TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    Nenhuma renda encontrada para o período.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}
