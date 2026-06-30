"use client";

import { Cell, Pie, PieChart } from "recharts";
import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/components/dashboard/formatters";
import type { BudgetPiePoint } from "@/lib/finance/dashboard-charts";
import { EmptyChartState } from "./EmptyChartState";

const pieConfig = { value: { label: "Orçado" } } satisfies ChartConfig;

export function BudgetPieChart({ data }: { data: BudgetPiePoint[] }) {
  const legendClass = data.length > 6
    ? "mt-4 grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
    : "mt-4 grid gap-2 sm:grid-cols-2";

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
                <ChartTooltip
                  content={<ChartTooltipContent hideLabel formatter={(value, name) => <span>{name}: {formatCurrency(Number(value))}</span>} />}
                />
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={56} outerRadius={96} paddingAngle={2}>
                  {data.map((item) => <Cell key={item.id} style={{ fill: item.fill }} />)}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className={legendClass}>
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
