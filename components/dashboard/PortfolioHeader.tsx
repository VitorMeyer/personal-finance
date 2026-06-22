import type { PortfolioSummary } from "@/types/finance";
import { formatCurrency, formatPercent } from "./formatters";

type PortfolioHeaderProps = {
  summary: PortfolioSummary;
};

export function PortfolioHeader({ summary }: PortfolioHeaderProps) {
  const isPositive = summary.monthlyChange >= 0;
  const symbol = isPositive ? "△ +" : "▽ -";
  const trendClass = isPositive ? "trendPositive" : "trendNegative";

  return (
    <header className="portfolioHeader">
      <p className="eyebrow">Personal Finance</p>
      <span className="mutedText">Meu patrimônio</span>
      <h1>{formatCurrency(summary.total)}</h1>
      <p className={trendClass}>
        {symbol}
        {formatCurrency(Math.abs(summary.monthlyChange))} · {formatPercent(summary.monthlyChangePercent)}% este mês
      </p>
    </header>
  );
}
