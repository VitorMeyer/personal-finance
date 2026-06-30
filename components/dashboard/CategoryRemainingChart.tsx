"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts";
import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/components/dashboard/formatters";
import { formatCompactCentsToBRL } from "@/lib/finance/currency";
import type { CategoryRemainingPoint } from "@/lib/finance/dashboard-charts";
import { EmptyChartState } from "./EmptyChartState";

const remainingConfig = { remaining: { label: "Restante", color: "var(--chart-remaining-positive)" } } satisfies ChartConfig;

function compactCurrency(value: number) {
  return formatCompactCentsToBRL(value);
}

export function CategoryRemainingChart({ data }: { data: CategoryRemainingPoint[] }) {
  const chartHeight = Math.max(288, data.length * 34);
  const nameMaxLen = Math.max(...data.map((item) => item.name.length), 0);
  const yAxisWidth = Math.min(160, Math.max(96, nameMaxLen * 7));
  const chartData = data.map((item) => ({ ...item, name: item.name.length > 20 ? `${item.name.slice(0, 19)}…` : item.name }));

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
