import type { Trend } from "@/types/finance";
import { formatCurrency } from "./formatters";

type FinancialMetricCardProps = {
  label: string;
  value: number;
  trend: Trend;
  helperText: string;
};

const trendClasses: Record<Trend, string> = {
  positive: "trendPositive",
  negative: "trendNegative",
  neutral: "trendNeutral",
};

export function FinancialMetricCard({ label, value, trend, helperText }: FinancialMetricCardProps) {
  return (
    <article className="metricCard">
      <span className="mutedText">{label}</span>
      <strong>{formatCurrency(value)}</strong>
      <small className={trendClasses[trend]}>{helperText}</small>
    </article>
  );
}
