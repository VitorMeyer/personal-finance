"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, XAxis, YAxis } from "recharts";
import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/components/dashboard/formatters";
import { formatCompactCentsToBRL } from "@/lib/finance/currency";
import type { BudgetPiePoint, CategoryRemainingPoint, MonthlyCashflowPoint } from "@/lib/finance/dashboard-charts";

const cashflowConfig = {
  income: { label: "Entrada", color: "var(--chart-income)" },
  expenses: { label: "Saída", color: "var(--chart-expense)" },
  savings: { label: "Poupança", color: "var(--chart-savings)" },
} satisfies ChartConfig;

const pieConfig = {
  value: { label: "Orçado" },
} satisfies ChartConfig;

const remainingConfig = {
  remaining: { label: "Restante", color: "var(--chart-remaining-positive)" },
} satisfies ChartConfig;

export function MonthlyCashflowChart({ data }: { data: MonthlyCashflowPoint[] }) {
  const hasValues = data.some((item) => item.income > 0 || item.expenses > 0 || item.savings > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fluxo mensal</CardTitle>
        <CardDescription>Entradas, saídas e poupança com o mês selecionado no centro.</CardDescription>
      </CardHeader>
      <CardContent>
        {hasValues ? (
          <ChartContainer config={cashflowConfig} className="h-72 w-full">
            <BarChart data={data} margin={{ top: 16, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => compactCurrency(Number(value))} />
              <ChartTooltip content={<ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="income" fill="var(--color-income)" radius={4} />
              <Bar dataKey="expenses" fill="var(--color-expenses)" radius={4} />
              <Bar dataKey="savings" fill="var(--color-savings)" radius={4} />
            </BarChart>
          </ChartContainer>
        ) : (
          <EmptyChartState message="Sem movimentações ou projeções suficientes para exibir o fluxo mensal." />
        )}
      </CardContent>
    </Card>
  );
}

export function BudgetPieChartCard({ data }: { data: BudgetPiePoint[] }) {
  const legendClassName = data.length > 6 ? "mt-4 grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2" : "mt-4 grid gap-2 sm:grid-cols-2";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orçamento por categoria</CardTitle>
        <CardDescription>Distribuição do orçamento planejado do mês.</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length ? (
          <>
            <ChartContainer config={pieConfig} className="h-72 w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(value, name) => <span>{name}: {formatCurrency(Number(value))}</span>} />} />
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={56} outerRadius={96} paddingAngle={2}>
                  {data.map((item) => <Cell key={item.id} style={{ fill: item.fill }} />)}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className={legendClassName}>
              {data.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.fill }} aria-hidden="true" />
                    <span className="truncate font-medium">{item.name}</span>
                  </div>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{formatCurrency(item.value)}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <EmptyChartState message="Defina valores orçados por categoria para ver a distribuição." />
        )}
      </CardContent>
    </Card>
  );
}

export function CategoryRemainingChartCard({ data }: { data: CategoryRemainingPoint[] }) {
  const chartHeight = Math.max(288, data.length * 34);
  const yAxisWidth = Math.min(160, Math.max(96, Math.max(...data.map((item) => item.name.length), 0) * 7));
  const chartData = data.map((item) => ({ ...item, name: truncateLabel(item.name) }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Restante por categoria</CardTitle>
        <CardDescription>Quanto ainda há disponível em cada categoria do orçamento.</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length ? (
          <ChartContainer config={remainingConfig} className="w-full" style={{ height: chartHeight }}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 48, left: 8, bottom: 8 }}>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(value) => compactCurrency(Number(value))} />
              <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={yAxisWidth} />
              <ChartTooltip content={<ChartTooltipContent formatter={(value) => formatCurrency(Number(value))} />} />
              <Bar dataKey="remaining" radius={4}>
                {chartData.map((item) => <Cell key={item.id} fill={item.fill} />)}
                <LabelList dataKey="remaining" position="insideRight" formatter={(value) => formatCurrency(Number(value) || 0)} className="fill-foreground text-[10px]" />
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : (
          <EmptyChartState message="Planeje ou registre gastos para visualizar valores restantes." />
        )}
      </CardContent>
    </Card>
  );
}

function EmptyChartState({ message }: { message: string }) {
  return <div className="flex min-h-72 items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{message}</div>;
}

function compactCurrency(value: number) {
  return formatCompactCentsToBRL(value);
}

function truncateLabel(value: string) {
  return value.length > 20 ? `${value.slice(0, 19)}…` : value;
}
