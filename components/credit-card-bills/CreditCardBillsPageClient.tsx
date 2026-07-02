"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, CheckCircle2, CreditCard, Lock, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/components/dashboard/formatters";
import type { Account, CreditCardBill } from "@/types/finance";

type CreditCardBillsPageClientProps = {
  initialBills: CreditCardBill[];
  accounts: Account[];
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

const statusLabels: Record<CreditCardBill["status"], string> = {
  open: "Aberta",
  closed: "Fechada",
  pending: "Pendente",
  paid: "Paga",
  canceled: "Cancelada",
};

const statusVariants: Record<CreditCardBill["status"], "default" | "secondary" | "destructive" | "outline"> = {
  open: "secondary",
  closed: "default",
  pending: "secondary",
  paid: "default",
  canceled: "outline",
};

export function CreditCardBillsPageClient({ initialBills, accounts }: CreditCardBillsPageClientProps) {
  const router = useRouter();
  const [bills] = useState(initialBills);
  const [accountFilter, setAccountFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const creditCardAccounts = accounts.filter((account) => account.type === "credit_card");

  const getAccountName = (accountId: string) =>
    accounts.find((account) => account.id === accountId)?.name ?? accountId;

  const filtered = bills
    .filter((bill) => !accountFilter || bill.accountId === accountFilter)
    .filter((bill) => !statusFilter || bill.status === statusFilter)
    .sort((left, right) => new Date(right.dueDate).getTime() - new Date(left.dueDate).getTime());

  const handleAction = async (billId: string, action: string, body?: Record<string, unknown>) => {
    setIsSubmitting(true);
    const response = await apiFetch(`/api/credit-card-bills/${billId}/${action}`, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    setIsSubmitting(false);

    if (response.ok) {
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Faturas de cartão</h1>
          <p className="text-sm text-muted-foreground">Acompanhe suas faturas e o impacto no orçamento mensal.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:flex sm:flex-wrap">
        <Select value={accountFilter} onValueChange={setAccountFilter}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Cartão">
            <SelectValue placeholder="Todos os cartões" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Todos</SelectItem>
            {creditCardAccounts.map((account) => (
              <SelectItem key={account.id} value={account.id}>{account.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40" aria-label="Status">
            <SelectValue placeholder="Todos os status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Todos</SelectItem>
            <SelectItem value="open">Aberta</SelectItem>
            <SelectItem value="closed">Fechada</SelectItem>
            <SelectItem value="pending">Pendente</SelectItem>
            <SelectItem value="paid">Paga</SelectItem>
            <SelectItem value="canceled">Cancelada</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.length ? (
          filtered.map((bill) => (
            <Card key={bill.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="flex min-w-0 items-center gap-2 text-sm font-medium">
                    <CreditCard className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{getAccountName(bill.accountId)}</span>
                  </CardTitle>
                  <Badge className="shrink-0" variant={statusVariants[bill.status] ?? "secondary"}>
                    {statusLabels[bill.status]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="size-3 shrink-0" aria-hidden="true" />
                    <span>{formatShortDate(bill.openingDate)} — {formatShortDate(bill.closingDate)}</span>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground sm:text-foreground">
                    Ref: {bill.referenceMonth.toString().padStart(2, "0")}/{bill.referenceYear}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Total</span>
                  <span className="text-lg font-semibold tabular-nums">
                    {formatCurrency(bill.totalAmount)}
                  </span>
                </div>

                <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <span>Vencimento: {formatShortDate(bill.dueDate)}</span>
                  {bill.paidAt ? (
                    <span className="text-primary">Pago em {formatShortDate(bill.paidAt)}</span>
                  ) : null}
                </div>

                <div className="grid gap-2 pt-2 sm:flex sm:flex-wrap">
                  {bill.status === "open" || bill.status === "closed" || bill.status === "pending" ? (
                    <>
                      <Button
                        className="w-full sm:w-auto"
                        variant="outline"
                        size="sm"
                        onClick={() => handleAction(bill.id, "pay", { paidAt: new Date().toISOString() })}
                        disabled={isSubmitting}
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        <span className="ml-1">Pagar</span>
                      </Button>
                      {bill.status === "open" ? (
                        <Button
                          className="w-full sm:w-auto"
                          variant="outline"
                          size="sm"
                          onClick={() => handleAction(bill.id, "close")}
                          disabled={isSubmitting}
                        >
                          <Lock className="size-3.5" aria-hidden="true" />
                          <span className="ml-1">Fechar</span>
                        </Button>
                      ) : null}
                      <Button
                        className="w-full sm:w-auto"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleAction(bill.id, "recalculate")}
                        disabled={isSubmitting}
                      >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        <span className="ml-1">Recalcular</span>
                      </Button>
                    </>
                  ) : null}
                  <Button asChild variant="link" size="sm" className="w-full sm:ml-auto sm:w-auto">
                    <Link href={`/credit-card-bills/${bill.id}`}>
                      Ver detalhes
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full rounded-lg border border-dashed p-12 text-center">
            <p className="text-sm font-medium">Nenhuma fatura encontrada.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {creditCardAccounts.length
                ? "Use a API ou importação para criar faturas de cartão de crédito."
                : "Cadastre um cartão de crédito para começar."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
