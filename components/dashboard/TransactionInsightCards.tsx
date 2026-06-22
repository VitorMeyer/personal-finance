import type { TransactionInsightSummary } from "@/types/finance";
import { SectionHeader } from "../ui/SectionHeader";
import { formatCurrency, formatTransactionCount } from "./formatters";

type TransactionInsightCardsProps = {
  summary: TransactionInsightSummary;
};

type InsightCardProps = {
  title: string;
  eyebrow: string;
  icon: string;
  value: string;
  helperText: string;
  tone: "positive" | "negative" | "neutral";
};

const insightToneClass = {
  positive: "insightCard--positive",
  negative: "insightCard--negative",
  neutral: "insightCard--neutral",
};

function InsightCard({ title, eyebrow, icon, value, helperText, tone }: InsightCardProps) {
  return (
    <article className={`insightCard ${insightToneClass[tone]}`} aria-label={`${title}: ${value}`}>
      <div className="insightCardHeader">
        <span className="insightIcon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <span className="insightEyebrow">{eyebrow}</span>
          <h3>{title}</h3>
        </div>
      </div>
      <strong>{value}</strong>
      <p>{helperText}</p>
    </article>
  );
}

export function TransactionInsightCards({ summary }: TransactionInsightCardsProps) {
  return (
    <section className="insightsSection" aria-labelledby="transaction-insights-title">
      <SectionHeader eyebrow="Inteligência" title="Alertas de transações" titleId="transaction-insights-title" />
      <div className="insightsGrid">
        <InsightCard
          eyebrow="Recorrentes"
          title="Fluxo previsto"
          icon="↻"
          value={formatTransactionCount(summary.recurring.count)}
          tone={summary.recurring.monthlyIncomeTotal >= summary.recurring.monthlyExpenseTotal ? "positive" : "negative"}
          helperText={`△ ${formatCurrency(summary.recurring.monthlyIncomeTotal)} entrando · ▽ ${formatCurrency(
            summary.recurring.monthlyExpenseTotal,
          )} saindo`}
        />
        <InsightCard
          eyebrow="Parcelas"
          title="Compromissos abertos"
          icon="◫"
          value={formatCurrency(summary.installments.remainingAmount)}
          tone={summary.installments.remainingAmount > 0 ? "negative" : "neutral"}
          helperText={`${formatTransactionCount(summary.installments.count)} · ${formatCurrency(
            summary.installments.openAmount,
          )} no período filtrado`}
        />
        <InsightCard
          eyebrow="Reembolsos"
          title="Valores a recuperar"
          icon="↥"
          value={formatCurrency(summary.reimbursements.pendingAmount)}
          tone={summary.reimbursements.pendingAmount > 0 ? "positive" : "neutral"}
          helperText={`✓ ${formatCurrency(summary.reimbursements.receivedAmount)} recebidos · ${summary.reimbursements.overdueCount} atrasados`}
        />
      </div>
    </section>
  );
}
