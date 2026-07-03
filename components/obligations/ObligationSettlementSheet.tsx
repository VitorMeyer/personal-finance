"use client";

import { useState } from "react";
import type { Account, Obligation } from "@/types/finance";
import { formatCurrency } from "@/components/dashboard/formatters";
import { ObligationUrgencyBadge } from "@/components/obligations/ObligationUrgencyBadge";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { TEXT_LIMITS } from "@/lib/validations/limits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export type ObligationSettlementData = {
  paidAt: string;
  accountId?: string;
  amount: number;
  note?: string;
};

type ObligationSettlementSheetProps = {
  obligation: Obligation;
  accounts: Account[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSettle: (data: ObligationSettlementData) => Promise<void>;
};

const typeLabels: Record<Obligation["type"], string> = {
  payable: "A pagar",
  receivable: "A receber",
};

const formatShortDate = (value: string) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
};

export function ObligationSettlementSheet({
  obligation,
  accounts,
  open,
  onOpenChange,
  onSettle,
}: ObligationSettlementSheetProps) {
  const today = new Date().toISOString().slice(0, 10);
  const isReceivable = obligation.type === "receivable";
  const actionLabel = isReceivable ? "Receber" : "Pagar";
  const actioningLabel = isReceivable ? "Recebendo..." : "Pagando...";
  const dateLabel = isReceivable ? "Data de recebimento" : "Data de pagamento";

  const [paidAt, setPaidAt] = useState(today);
  const [accountId, setAccountId] = useState(obligation.accountId ?? "");
  const [amount, setAmount] = useState(obligation.amount);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!paidAt) {
      setError("Data é obrigatória.");
      return;
    }
    if (amount <= 0) {
      setError("Valor deve ser positivo.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSettle({
        paidAt,
        accountId: accountId || undefined,
        amount,
        note: note.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : `Erro ao ${actionLabel.toLowerCase()} obrigação`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col overflow-y-auto sm:max-w-xl"
        showCloseButton={false}
      >
        <SheetHeader>
          <SheetTitle>{actionLabel} obrigação</SheetTitle>
          <SheetDescription>
            Confirme os dados para {actionLabel.toLowerCase()} esta obrigação.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-4 px-6 pt-4">
          {/* Obligation summary */}
          <div className="rounded-md border border-border bg-muted/30 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {obligation.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {typeLabels[obligation.type]}
                </p>
              </div>
              <ObligationUrgencyBadge
                obligation={obligation}
                today={today}
                showLabel
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-md border bg-card p-3">
                <p className="text-xs text-muted-foreground">Valor original</p>
                <p
                  className={`mt-1 font-semibold tabular-nums ${
                    isReceivable ? "text-primary" : "text-destructive"
                  }`}
                >
                  {isReceivable ? "+ " : "- "}
                  {formatCurrency(obligation.amount)}
                </p>
              </div>
              <div className="rounded-md border bg-card p-3">
                <p className="text-xs text-muted-foreground">Vencimento</p>
                <p className="mt-1 font-medium tabular-nums text-foreground">
                  {formatShortDate(obligation.dueDate)}
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col gap-4"
          >
            {error ? (
              <div
                className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                role="alert"
              >
                {error}
              </div>
            ) : null}

            {/* Settlement Date */}
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="settle-date">
                {dateLabel}
              </label>
              <Input
                id="settle-date"
                type="date"
                value={paidAt}
                onChange={(event) => setPaidAt(event.target.value)}
                required
              />
            </div>

            {/* Account */}
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="settle-account">
                Conta
              </label>
              <select
                id="settle-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecionar conta</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Final Amount */}
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="settle-amount">
                Valor final (R$)
              </label>
              <MoneyInput
                ariaLabel="Valor final da liquidação em reais"
                className="w-full"
                id="settle-amount"
                value={amount}
                onCommit={setAmount}
              />
            </div>

            {/* Optional Note */}
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="settle-note">
                Observação
                <span className="text-xs text-muted-foreground ml-1">(opcional)</span>
              </label>
              <textarea
                id="settle-note"
                value={note}
                maxLength={TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Ex: Pago com 2 dias de atraso, valor ajustado..."
                rows={2}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <SheetFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? actioningLabel : `Confirmar ${actionLabel.toLowerCase()}`}
              </Button>
            </SheetFooter>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
