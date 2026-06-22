import type { Transaction } from "@/types/finance";
import { TransactionItem } from "./TransactionItem";

type TransactionListProps = {
  transactions: Transaction[];
  hasActiveFilters?: boolean;
};

type EmptyFilteredStateProps = {
  title: string;
  description?: string;
};

export function EmptyFilteredState({ title, description }: EmptyFilteredStateProps) {
  return (
    <div className="emptyState" role="status" aria-live="polite">
      <span className="emptyStateIcon" aria-hidden="true">
        ○
      </span>
      <div>
        <h3>{title}</h3>
        <p>
          {description ??
            "Os filtros ativos podem estar ocultando dados. Ajuste o período, contexto ou tipo para ver mais resultados."}
        </p>
      </div>
    </div>
  );
}

export function TransactionList({ transactions, hasActiveFilters = false }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <EmptyFilteredState
        title={hasActiveFilters ? "Nenhuma transação encontrada" : "Ainda não há transações"}
        description={
          hasActiveFilters
            ? "Os filtros ativos podem estar ocultando lançamentos. Tente ampliar o período ou mudar contexto e tipo."
            : "Quando houver lançamentos no período, eles aparecerão aqui para revisão."
        }
      />
    );
  }

  return (
    <ul className="transactionList">
      {transactions.map((transaction) => (
        <TransactionItem key={transaction.id} transaction={transaction} />
      ))}
    </ul>
  );
}
