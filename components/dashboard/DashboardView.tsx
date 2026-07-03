"use client";

import { useEffect, useMemo, useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import { MonthlyCashflowChart } from "@/components/dashboard/MonthlyCashflowChart";
import { BudgetPieChart } from "@/components/dashboard/BudgetPieChart";
import { CategoryRemainingChart } from "@/components/dashboard/CategoryRemainingChart";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { BudgetCategoryTable } from "@/components/dashboard/BudgetCategoryTable";
import { SummaryTables } from "@/components/dashboard/SummaryTables";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { EmptyBudgetState } from "@/components/dashboard/EmptyBudgetState";
import { UrgentObligationsTable } from "@/components/dashboard/UrgentObligationsTable";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useBudgetPlan } from "@/hooks/useBudgetPlan";
import { useCashflowData } from "@/hooks/useCashflowData";
import { usePlannedVsActual } from "@/hooks/usePlannedVsActual";
import { getCurrentUtcMonth } from "@/lib/shared/date-utils";
import type { Account, Category, CreditCardBill, Obligation, Transaction } from "@/types/finance";
import type { BudgetPlanResult } from "@/lib/budgets/types";

type DashboardViewProps = {
  accounts: Account[];
  categories: Category[];
  creditCardBills: CreditCardBill[];
  initialBudgetPlan: BudgetPlanResult;
  obligations: Obligation[];
  transactions: Transaction[];
  userName: string;
};

export function DashboardView({
  accounts,
  categories,
  creditCardBills,
  initialBudgetPlan,
  obligations,
  transactions,
  userName,
}: DashboardViewProps) {
  const { context } = useFinancialContext();
  const currentMonth = useMemo(() => getCurrentUtcMonth(), []);
  const initialYear = currentMonth.year;
  const initialMonth = currentMonth.month;
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);

  const { budgetPlan, budgetImpact, refreshBudgetPlan } =
    useBudgetPlan(initialBudgetPlan);
  const { cashflow, refreshCashflow } = useCashflowData(initialYear, initialMonth);

  const dashboard = useDashboardData({
    accounts,
    budgetPlan,
    transactions,
    context,
    selectedYear: year,
    selectedMonth: month,
  });

  const anchorDate = useMemo(
    () => new Date(Date.UTC(year, month - 1, 1)),
    [year, month],
  );

  const plannedVsActual = usePlannedVsActual({
    transactions,
    creditCardBills,
    accounts,
    budgetPlan,
    context,
    anchorDate,
    pastMonths: dashboard.pastMonths,
    futureMonths: dashboard.futureMonths,
  });

  useEffect(() => {
    void refreshBudgetPlan(year, month);
  }, [context, month, year]);

  useEffect(() => {
    void refreshCashflow(year, month);
  }, [month, year]);

  const contextLabel = context === "business" ? "Empresa" : "Pessoal";

  return (
    <div className="space-y-6">
      <DashboardHeader
        userName={userName}
        contextLabel={contextLabel}
        year={year}
        month={month}
        transactions={transactions}
        onYearChange={setYear}
        onMonthChange={setMonth}
      />

      <section
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        aria-label="Indicadores financeiros"
      >
        <MetricCard
          title="Saldo atual"
          value={dashboard.currentBalance}
          helper="Disponível nas contas ativas"
          tone="positive"
        />
        <MetricCard
          title="Total orçado"
          value={dashboard.totalBudgeted}
          helper="Definido no orçamento mensal"
        />
        <MetricCard
          title="Resta pra gastar"
          value={dashboard.remainingToSpend}
          helper="Planejado em gastos menos gasto real"
          tone={dashboard.remainingToSpend < 0 ? "negative" : "default"}
        />
        <MetricCard
          title="Total gasto"
          value={dashboard.totalSpent}
          helper="Despesas realizadas no mês"
          tone="negative"
        />
      </section>

      <section
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        aria-label="Status do orçamento e caixa"
      >
        <MetricCard
          title="Reservado para metas"
          value={dashboard.plannedSavings}
          helper="Caixinhas planejadas no mês"
          tone="positive"
        />
        <MetricCard
          title={dashboard.unallocated < 0 ? "Excedido" : "Não alocado"}
          value={dashboard.unallocated}
          helper="Orçamento total menos gastos e metas"
          tone={dashboard.unallocated < 0 ? "negative" : "positive"}
        />
        <MetricCard
          title="Entradas realizadas"
          value={cashflow?.realized.inflow ?? 0}
          helper="Dinheiro que entrou"
          tone="positive"
        />
        <MetricCard
          title="Saídas realizadas"
          value={cashflow?.realized.outflow ?? 0}
          helper="Dinheiro que saiu"
          tone="negative"
        />
      </section>

      <EmptyBudgetState hasBudget={dashboard.hasBudget} />

      <UrgentObligationsTable
        obligations={obligations}
        categories={categories}
      />

      <section aria-label="Gráficos financeiros">
        <MonthlyCashflowChart data={plannedVsActual} />
      </section>

      <section
        className="grid gap-6 xl:grid-cols-2"
        aria-label="Gráficos do orçamento mensal"
      >
        <BudgetPieChart data={dashboard.budgetPieData} />
        <CategoryRemainingChart data={dashboard.categoryRemainingData} />
      </section>

      {budgetImpact ? (
        <MetricCard
          title="Impacto financeiro real"
          value={Math.abs(budgetImpact.net)}
          helper={`${budgetImpact.itemCount} itens — ${budgetImpact.label}`}
          tone={budgetImpact.net < 0 ? "negative" : "positive"}
        />
      ) : null}

      <SummaryTables
        summary={dashboard.summary}
        incomes={dashboard.incomes}
        viewIncome={dashboard.summary.income}
        viewExpenses={dashboard.summary.expenses}
      />

      <BudgetCategoryTable budgets={dashboard.budgetsByCategory} />
    </div>
  );
}
