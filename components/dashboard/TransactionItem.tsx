import type { Transaction } from "@/types/finance";
import { formatCurrency, getTransactionMetadataBadges } from "./formatters";

type TransactionItemProps = {
  transaction: Transaction;
};

export function TransactionItem({ transaction }: TransactionItemProps) {
  const isIncome = transaction.type === "income";
  const prefix = isIncome ? "+" : "-";
  const marker = isIncome ? "△" : "▽";
  const badges = getTransactionMetadataBadges(transaction);

  return (
    <li className="transactionItem">
      <div className="transactionDetails">
        <strong className="transactionTitle">{transaction.title}</strong>
        <span className="transactionMeta">
          {transaction.category} · {transaction.date}
        </span>
        {badges.length > 0 && (
          <ul className="metadataBadges" aria-label="Metadados da transação">
            {badges.map((badge) => (
              <li
                className={`metadataBadge metadataBadge--${badge.tone}`}
                key={badge.key}
                title={badge.title}
              >
                <span aria-hidden="true">{badge.icon}</span>
                <span>{badge.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <strong
        className={`transactionAmount ${isIncome ? "trendPositive" : "trendNegative"}`}
        aria-label={`${isIncome ? "Entrada" : "Saída"} de ${formatCurrency(transaction.amount)}`}
      >
        {marker} {prefix} {formatCurrency(transaction.amount)}
      </strong>
    </li>
  );
}
