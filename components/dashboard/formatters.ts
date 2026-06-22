import type { RecurrenceFrequency, ReimbursementStatus, Transaction } from "@/types/finance";
import { formatCentsToBRL } from "@/lib/finance/currency";

export function formatCurrency(value: number) {
  return formatCentsToBRL(value);
}

const recurrenceLabels: Record<RecurrenceFrequency, string> = {
  daily: "diária",
  weekly: "semanal",
  monthly: "mensal",
  quarterly: "trimestral",
  yearly: "anual",
};

const reimbursementLabels: Record<ReimbursementStatus, string> = {
  pending: "pendente",
  partial: "parcial",
  received: "recebido",
  not_reimbursable: "não reembolsável",
};

export type TransactionMetadataBadge = {
  key: string;
  icon: string;
  label: string;
  tone: "positive" | "negative" | "neutral";
  title: string;
};

export function getTransactionMetadataBadges(transaction: Transaction): TransactionMetadataBadge[] {
  return [
    transaction.recurrence && {
      key: "recurrence",
      icon: "↻",
      label: `Recorrência ${recurrenceLabels[transaction.recurrence.frequency]}`,
      tone: transaction.type === "income" ? "positive" : "negative",
      title: `Transação recorrente com frequência ${recurrenceLabels[transaction.recurrence.frequency]}`,
    },
    transaction.installment && {
      key: "installment",
      icon: "◫",
      label: `Parcela ${transaction.installment.current}/${transaction.installment.total}`,
      tone: "neutral",
      title: `Compra parcelada: parcela ${transaction.installment.current} de ${transaction.installment.total}`,
    },
    transaction.reimbursement && {
      key: "reimbursement",
      icon: transaction.reimbursement.status === "received" ? "✓" : "↥",
      label: `Reembolso ${reimbursementLabels[transaction.reimbursement.status]}`,
      tone: transaction.reimbursement.status === "received" ? "positive" : "negative",
      title: `Status do reembolso: ${reimbursementLabels[transaction.reimbursement.status]}`,
    },
  ].filter((badge): badge is TransactionMetadataBadge => Boolean(badge));
}

export function formatPercent(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value);
}

export function formatCompactPercent(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTransactionCount(count: number) {
  return `${count} ${count === 1 ? "transação" : "transações"}`;
}
