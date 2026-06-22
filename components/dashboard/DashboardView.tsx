"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Account, Category, Transaction } from "@/types/finance";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import { BudgetPieChartCard, CategoryRemainingChartCard, MonthlyCashflowChart } from "@/components/dashboard/DashboardCharts";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  buildCategoryBudgetRow,
  calculateRemaining,
  calculateTotalPlannedSavings,
  calculateTotalPlannedSpending,
  calculateUnallocated,
  type BudgetUsageStatus,
} from "@/lib/budgets/calculations";
import { buildBudgetPieData, buildCategoryRemainingData, buildMonthlyCashflowSeries } from "@/lib/finance/dashboard-charts";
import { formatCurrency } from "./formatters";

type DashboardViewProps = {
  accounts: Account[];
  categories: Category[];
  initialBudgetPlan: BudgetPlanResult;
  transactions: Transaction[];
  userName: string;
};

type MetricCardProps = {
  title: string;
  value: number;
  helper: string;
  tone?: "default" | "positive" | "negative";
};

const monthLabels = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

const getLatestTransactionDate = (transactions: readonly Transaction[]) =>
  transactions
    .map((transaction) => toDate(transaction.date))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((left, right) => right.getTime() - left.getTime())[0] ?? new Date();

const isInMonth = (transaction: Transaction, year: number, month: number) => {
  const date = toDate(transaction.date);

  return date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month;
};

const sumTransactions = (transactions: readonly Transaction[], type?: Transaction["type"]) =>
  transactions
    .filter((transaction) => !type || transaction.type === type)
    .reduce((total, transaction) => total + transaction.amount, 0);

const sumAccountBalances = (accounts: readonly Account[], type?: Account["type"]) =>
  accounts
    .filter((account) => account.isActive !== false)
    .filter((account) => !type || account.type === type)
    .reduce((total, account) => total + account.balance, 0);

const statusConfig: Record<BudgetUsageStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  on_track: { label: "No ritmo", variant: "secondary" },
  warning: { label: "Atenção", variant: "outline" },
  completed: { label: "Completo", variant: "default" },
  exceeded: { label: "Excedido", variant: "destructive" },
};

function MetricCard({ title, value, helper, tone = "default" }: MetricCardProps) {
  const valueClass = tone === "positive" ? "text-primary" : tone === "negative" ? "text-destructive" : "text-foreground";

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-semibold tabular-nums ${valueClass}`}>{formatCurrency(value)}</div>
        <p className="mt-1 text-sm text-muted-foreground">{helper}</p>
      </CardContent>
    </Card>
  );
}

export function DashboardView({ accounts, initialBudgetPlan, transactions, userName }: DashboardViewProps) {
  const isMobile = useIsMobile();
  const { context } = useFinancialContext();
  const latestDate = useMemo(() => getLatestTransactionDate(transactions), [transactions]);
  const availableYears = useMemo(() => {
    const years = transactions.map((transaction) => toDate(transaction.date).getUTCFullYear());
    return [...new Set([...years, latestDate.getUTCFullYear()])].sort((left, right) => right - left);
  }, [latestDate, transactions]);
  const [year, setYear] = useState(String(latestDate.getUTCFullYear()));
  const [month, setMonth] = useState(String(latestDate.getUTCMonth() + 1).padStart(2, "0"));
  const [budgetPlan, setBudgetPlan] = useState(initialBudgetPlan);
  const selectedYear = Number(year);
  const selectedMonth = Number(month);

  const refreshBudgetPlan = async (nextContext = context, nextYear = selectedYear, nextMonth = selectedMonth) => {
    const response = await fetch(`/api/budgets?context=${nextContext}&year=${nextYear}&month=${nextMonth}`);
    setBudgetPlan((await response.json()) as BudgetPlanResult);
  };

  const handleYearChange = (value: string) => {
    const nextYear = Number(value);
    setYear(value);
    void refreshBudgetPlan(context, nextYear, selectedMonth);
  };

  const handleMonthChange = (value: string) => {
    const nextMonth = Number(value);
    setMonth(value);
    void refreshBudgetPlan(context, selectedYear, nextMonth);
  };

  const dashboard = useMemo(() => {
    const contextTransactions = transactions.filter((transaction) => transaction.context === context);
    const contextAccounts = accounts.filter((account) => account.context === context);
    const monthTransactions = contextTransactions.filter((transaction) => isInMonth(transaction, selectedYear, selectedMonth));
    const incomes = monthTransactions
      .filter((transaction) => transaction.type === "income")
      .sort((left, right) => toDate(right.date).getTime() - toDate(left.date).getTime());
    const totalIncome = sumTransactions(monthTransactions, "income");
    const totalSpent = sumTransactions(monthTransactions, "expense");
    const investments = sumAccountBalances(contextAccounts, "investment");
    const debts = sumAccountBalances(contextAccounts, "loan") + sumAccountBalances(contextAccounts, "credit_card");
    const totalBudgeted = budgetPlan.header?.totalBudgetAmount ?? 0;
    const plannedSpending = calculateTotalPlannedSpending(budgetPlan.categoryBudgets);
    const plannedSavings = calculateTotalPlannedSavings(budgetPlan.savingsContributions);
    const unallocated = calculateUnallocated(totalBudgeted, plannedSpending, plannedSavings);
    const budgetsByCategory = budgetPlan.categories.map((item) =>
      buildCategoryBudgetRow(item.category, item.budget ?? undefined, item.spentAmount),
    );
    const anchorDate = new Date(Date.UTC(selectedYear, selectedMonth - 1, 1));
    const pastMonths = isMobile ? 2 : 6;
    const futureMonths = isMobile ? 2 : 6;
    const monthlyCashflow = buildMonthlyCashflowSeries({
      transactions: contextTransactions,
      context,
      anchorDate,
      pastMonths,
      futureMonths,
      plannedSavings,
    });

    return {
      currentBalance: sumAccountBalances(contextAccounts),
      hasBudget: Boolean(budgetPlan.header),
      plannedSavings,
      plannedSpending,
      totalBudgeted,
      remainingToSpend: calculateRemaining(plannedSpending, totalSpent),
      totalSpent,
      unallocated,
      summary: { income: totalIncome, expenses: totalSpent, investments, debts },
      incomes,
      budgetsByCategory,
      budgetPieData: buildBudgetPieData(budgetPlan),
      categoryRemainingData: buildCategoryRemainingData(budgetsByCategory),
      monthlyCashflow,
    };
  }, [accounts, budgetPlan, context, isMobile, selectedMonth, selectedYear, transactions]);

  useEffect(() => {
    const refreshCurrentBudgetPlan = async () => {
      const response = await fetch(`/api/budgets?context=${context}&year=${selectedYear}&month=${selectedMonth}`);
      setBudgetPlan((await response.json()) as BudgetPlanResult);
    };

    void refreshCurrentBudgetPlan();
  }, [context, selectedMonth, selectedYear]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    console.log("[DashboardView] dados recebidos", {
      accounts,
      budgetPlan,
      context,
      monthlyCashflow: dashboard.monthlyCashflow,
      selectedMonth,
      selectedYear,
      summary: dashboard.summary,
      transactions,
    });
  }, [accounts, budgetPlan, context, dashboard.monthlyCashflow, dashboard.summary, selectedMonth, selectedYear, transactions]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Olá, {userName}</h1>
          <p className="text-sm text-muted-foreground">Aqui está o resumo financeiro do seu mês.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex min-h-10 items-center rounded-md border px-3 text-sm text-muted-foreground">
            Contexto: <span className="ml-1 font-medium text-foreground">{context === "business" ? "Empresa" : "Pessoal"}</span>
          </div>
          <Select value={year} onValueChange={handleYearChange}>
            <SelectTrigger className="w-28" aria-label="Ano">
              <SelectValue placeholder="Ano" />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map((availableYear) => (
                <SelectItem key={availableYear} value={String(availableYear)}>
                  {availableYear}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={month} onValueChange={handleMonthChange}>
            <SelectTrigger className="w-36" aria-label="Mês">
              <SelectValue placeholder="Mês" />
            </SelectTrigger>
            <SelectContent>
              {monthLabels.map((label, index) => (
                <SelectItem key={label} value={String(index + 1).padStart(2, "0")}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores financeiros">
        <MetricCard title="Saldo atual" value={dashboard.currentBalance} helper="Disponível nas contas ativas" tone="positive" />
        <MetricCard title="Total orçado" value={dashboard.totalBudgeted} helper="Definido no orçamento mensal" />
        <MetricCard title="Resta pra gastar" value={dashboard.remainingToSpend} helper="Planejado em gastos menos gasto real" tone={dashboard.remainingToSpend < 0 ? "negative" : "default"} />
        <MetricCard title="Total gasto" value={dashboard.totalSpent} helper="Despesas realizadas no mês" tone="negative" />
      </section>

      <section className="grid gap-4 md:grid-cols-2" aria-label="Status do orçamento">
        <MetricCard title="Reservado para metas" value={dashboard.plannedSavings} helper="Caixinhas planejadas no mês" tone="positive" />
        <MetricCard title={dashboard.unallocated < 0 ? "Excedido" : "Não alocado"} value={dashboard.unallocated} helper="Orçamento total menos gastos e metas" tone={dashboard.unallocated < 0 ? "negative" : "positive"} />
      </section>

      {!dashboard.hasBudget ? (
        <div className="rounded-lg border border-dashed p-6 text-center">
          <p className="text-sm font-medium">Nenhum orçamento definido para este mês.</p>
          <p className="mt-1 text-sm text-muted-foreground">Crie um orçamento mensal para comparar planejado, gasto real e saldo restante.</p>
          <Button asChild className="mt-4">
            <Link href="/settings/budgets">Criar orçamento</Link>
          </Button>
        </div>
      ) : null}

      <section aria-label="Gráficos financeiros">
        <MonthlyCashflowChart data={dashboard.monthlyCashflow} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2" aria-label="Gráficos do orçamento mensal">
        <BudgetPieChartCard data={dashboard.budgetPieData} />
        <CategoryRemainingChartCard data={dashboard.categoryRemainingData} />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Resumo</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                <TableRow><TableCell>Renda</TableCell><TableCell className="text-right font-medium tabular-nums text-primary">{formatCurrency(dashboard.summary.income)}</TableCell></TableRow>
                <TableRow><TableCell>Despesas</TableCell><TableCell className="text-right font-medium tabular-nums">{formatCurrency(dashboard.summary.expenses)}</TableCell></TableRow>
                <TableRow><TableCell>Investimento</TableCell><TableCell className="text-right font-medium tabular-nums">{formatCurrency(dashboard.summary.investments)}</TableCell></TableRow>
                <TableRow><TableCell>Dívidas</TableCell><TableCell className="text-right font-medium tabular-nums text-destructive">{formatCurrency(dashboard.summary.debts)}</TableCell></TableRow>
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
                {dashboard.incomes.length ? dashboard.incomes.map((income) => (
                  <TableRow key={income.id}>
                    <TableCell className="font-medium">{income.title}</TableCell>
                    <TableCell className="text-muted-foreground">{income.category}</TableCell>
                    <TableCell className="text-muted-foreground">{income.date}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums text-primary">{formatCurrency(income.amount)}</TableCell>
                  </TableRow>
                )) : (
                  <TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">Nenhuma renda encontrada para o período.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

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
              {dashboard.budgetsByCategory.length ? dashboard.budgetsByCategory.map((category) => (
                <TableRow key={category.id}>
                  <TableCell><span className="flex size-8 items-center justify-center rounded-md bg-muted">{category.icon}</span></TableCell>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(category.plannedAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(category.spentAmount)}</TableCell>
                  <TableCell className={`text-right tabular-nums ${category.remainingAmount < 0 ? "text-destructive" : "text-muted-foreground"}`}>{formatCurrency(category.remainingAmount)}</TableCell>
                  <TableCell className="min-w-32"><ProgressBar value={category.progress} status={category.status} /></TableCell>
                  <TableCell><BudgetStatusBadge status={category.status} /></TableCell>
                </TableRow>
              )) : (
                <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Nenhum orçamento por categoria encontrado para o período.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function ProgressBar({ value, status }: { value: number; status: BudgetUsageStatus }) {
  const indicatorClass = status === "exceeded" ? "bg-destructive" : status === "warning" ? "bg-foreground" : "bg-primary";

  return (
    <div className="h-2 rounded-full bg-muted" aria-label={`Progresso ${Math.round(value)}%`} role="img">
      <div className={`h-full rounded-full ${indicatorClass}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function BudgetStatusBadge({ status }: { status: BudgetUsageStatus }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
