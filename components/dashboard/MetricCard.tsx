"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "./formatters";

type MetricCardProps = {
  title: string;
  value: number;
  helper: string;
  tone?: "default" | "positive" | "negative";
};

export function MetricCard({ title, value, helper, tone = "default" }: MetricCardProps) {
  const valueClass =
    tone === "positive"
      ? "text-primary"
      : tone === "negative"
        ? "text-destructive"
        : "text-foreground";

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-semibold tabular-nums ${valueClass}`}>
          {formatCurrency(value)}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{helper}</p>
      </CardContent>
    </Card>
  );
}
