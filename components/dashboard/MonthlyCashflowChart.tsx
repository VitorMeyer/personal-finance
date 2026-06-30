"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { ChartConfig } from "@/components/ui/chart";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/components/dashboard/formatters";
import { formatCompactCentsToBRL } from "@/lib/finance/currency";
import type { PlannedVsActualPoint } from "@/hooks/usePlannedVsActual";
import type { MonthlyCashflowPoint } from "@/lib/finance/dashboard-charts";
import { EmptyChartState } from "./EmptyChartState";

type ChartDataPoint = PlannedVsActualPoint | MonthlyCashflowPoint;

const cashflowConfig = {
  actualIncome: { label: "Renda real", color: "var(--chart-income)" },
  plannedIncome: { label: "Renda prevista", color: "var(--chart-income)" },
  budgetedExpenses: { label: "Orçado", color: "var(--chart-expense)" },
  spentWithinBudgetExpenses: { label: "Gasto", color: "var(--chart-expense)" },
  overBudgetExpenses: { label: "Excedido", color: "var(--destructive)" },
  actualSavings: { label: "Poupança real", color: "var(--chart-savings)" },
  plannedSavings: { label: "Poupança prevista", color: "var(--chart-savings)" },
} satisfies ChartConfig;

function compactCurrency(value: number) {
  return formatCompactCentsToBRL(value);
}

function isPlannedVsActual(point: ChartDataPoint): point is PlannedVsActualPoint {
  return "actualIncome" in point;
}

function normalizeData(raw: ChartDataPoint[]): PlannedVsActualPoint[] {
  return raw.map((point) =>
    isPlannedVsActual(point)
      ? point
      : {
          monthKey: point.monthKey,
          label: point.label,
          actualIncome: point.income,
          plannedIncome: 0,
          actualExpenses: point.expenses,
          plannedExpenses: 0,
          budgetedExpenses: 0,
          spentWithinBudgetExpenses: point.expenses,
          remainingBudgetExpenses: 0,
          overBudgetExpenses: 0,
          actualSavings: point.savings,
          plannedSavings: 0,
        },
  );
}

export function MonthlyCashflowChart({ data }: { data: ChartDataPoint[] }) {
  const normalized = normalizeData(data);
  const hasValues = normalized.some(
    (item) =>
      item.actualIncome > 0 ||
      item.plannedIncome > 0 ||
      item.actualExpenses > 0 ||
      item.plannedExpenses > 0 ||
      item.budgetedExpenses > 0 ||
      item.spentWithinBudgetExpenses > 0 ||
      item.remainingBudgetExpenses > 0 ||
      item.overBudgetExpenses > 0 ||
      item.actualSavings > 0 ||
      item.plannedSavings > 0,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fluxo mensal</CardTitle>
        <CardDescription>
          Renda, gasto e poupança lado a lado — real sólido, previsto/orçado zebrado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasValues ? (
          <ChartContainer config={cashflowConfig} className="h-72 w-full">
            <BarChart
              data={normalized}
              barCategoryGap="20%"
              barGap="4%"
              margin={{ top: 16, right: 8, left: 8, bottom: 0 }}
            >
              <defs>
                <pattern
                  id="stripe-income"
                  patternUnits="userSpaceOnUse"
                  width="4"
                  height="4"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="4"
                    stroke="var(--chart-income)"
                    strokeWidth="2"
                    strokeOpacity="0.6"
                  />
                </pattern>
                <pattern
                  id="stripe-expenses"
                  patternUnits="userSpaceOnUse"
                  width="4"
                  height="4"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="4"
                    stroke="var(--chart-expense)"
                    strokeWidth="2"
                    strokeOpacity="0.6"
                  />
                </pattern>
                <pattern
                  id="stripe-savings"
                  patternUnits="userSpaceOnUse"
                  width="4"
                  height="4"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="4"
                    stroke="var(--chart-savings)"
                    strokeWidth="2"
                    strokeOpacity="0.6"
                  />
                </pattern>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => compactCurrency(Number(value))}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />

              <Bar
                dataKey="actualIncome"
                stackId="income"
                fill="var(--color-actualIncome)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="plannedIncome"
                stackId="income"
                fill="url(#stripe-income)"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="spentWithinBudgetExpenses"
                stackId="expenses"
                fill="var(--color-spentWithinBudgetExpenses)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="remainingBudgetExpenses"
                stackId="expenses"
                fill="url(#stripe-expenses)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="overBudgetExpenses"
                stackId="expenses"
                fill="var(--color-overBudgetExpenses)"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="actualSavings"
                stackId="savings"
                fill="var(--color-actualSavings)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="plannedSavings"
                stackId="savings"
                fill="url(#stripe-savings)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <EmptyChartState message="Sem movimentações ou projeções suficientes para exibir o fluxo mensal." />
        )}
      </CardContent>
    </Card>
  );
}
