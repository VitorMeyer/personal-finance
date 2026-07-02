"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Calendar, CheckCircle2, CreditCard, Lock, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/components/dashboard/formatters";
import type { Account } from "@/types/finance";
import type { CreditCardBillWithTransactions } from "@/lib/db/credit-card-bills";

type CreditCardBillDetailProps = {
  bill: CreditCardBillWithTransactions;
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

const statusLabels: Record<string, string> = {
  open: "Aberta",
  closed: "Fechada",
  pending: "Pendente",
  paid: "Paga",
  canceled: "Cancelada",
};

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  open: "secondary",
  closed: "default",
  pending: "secondary",
  paid: "default",
  canceled: "outline",
};

export function CreditCardBillDetail({ bill, accounts }: CreditCardBillDetailProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentBill, setCurrentBill] = useState(bill);

  const account = accounts.find((account) => account.id === currentBill.accountId);
  const accountName = account?.name ?? currentBill.accountId;

  const handleAction = async (action: string, body?: Record<string, unknown>) => {
    setIsSubmitting(true);
    const response = await apiFetch(`/api/credit-card-bills/${currentBill.id}/${action}`, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    setIsSubmitting(false);

    if (response.ok) {
      const updated = (await response.json()) as CreditCardBillWithTransactions;
      setCurrentBill({ ...currentBill, ...updated });
      router.refresh();
    }
  };

  const timeline = [
    {
      date: currentBill.openingDate,
      label: "Abertura da fatura",
      icon: <Calendar className="size-4 text-muted-foreground" />,
    },
    {
      date: currentBill.closingDate,
      label: "Fechamento",
      icon: currentBill.status !== "open" ? <Lock className="size-4 text-primary" /> : <Calendar className="size-4 text-muted-foreground" />,
    },
    {
      date: currentBill.dueDate,
      label: "Vencimento",
      icon: <Calendar className="size-4 text-muted-foreground" />,
    },
    ...(currentBill.paidAt
      ? [
          {
            date: currentBill.paidAt,
            label: "Pagamento",
            icon: <CheckCircle2 className="size-4 text-primary" />,
          },
        ]
      : []),
  ].sort((left, right) => new Date(left.date).getTime() - new Date(right.date).getTime());

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/credit-card-bills">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="sr-only">Voltar para faturas</span>
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{accountName}</h1>
          <p className="text-sm text-muted-foreground">
            Fatura {currentBill.referenceMonth.toString().padStart(2, "0")}/{currentBill.referenceYear}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={statusVariants[currentBill.status] ?? "secondary"}>
              {statusLabels[currentBill.status] ?? currentBill.status}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(currentBill.totalAmount)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Período</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm tabular-nums">
              {formatShortDate(currentBill.openingDate)} — {formatShortDate(currentBill.closingDate)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Vencimento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm tabular-nums">{formatShortDate(currentBill.dueDate)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {currentBill.status === "open" || currentBill.status === "closed" || currentBill.status === "pending" ? (
          <>
            <Button
              onClick={() =>
                handleAction("pay", { paidAt: new Date().toISOString() })
              }
              disabled={isSubmitting}
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span className="ml-2">Pagar fatura</span>
            </Button>
            {currentBill.status === "open" ? (
              <Button variant="outline" onClick={() => handleAction("close")} disabled={isSubmitting}>
                <Lock className="size-4" aria-hidden="true" />
                <span className="ml-2">Fechar fatura</span>
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => handleAction("recalculate")} disabled={isSubmitting}>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span className="ml-2">Recalcular</span>
            </Button>
          </>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {timeline.map((event, index) => (
                <div key={event.label} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    {event.icon}
                    {index < timeline.length - 1 ? (
                      <div className="mt-1 h-6 w-px bg-border" aria-hidden="true" />
                    ) : null}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{event.label}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {formatShortDate(event.date)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Compras vinculadas</CardTitle>
          </CardHeader>
          <CardContent>
            <MobileBillTransactions transactions={currentBill.transactions} />
            <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="w-28">Data</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentBill.transactions.length ? (
                  currentBill.transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="font-medium">{transaction.title}</TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {formatShortDate(transaction.date)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-destructive">
                        - {formatCurrency(transaction.amount)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                      Nenhuma compra vinculada a esta fatura.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MobileBillTransactions({ transactions }: { transactions: CreditCardBillWithTransactions["transactions"] }) {
  if (!transactions.length) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground md:hidden">
        Nenhuma compra vinculada a esta fatura.
      </div>
    );
  }

  return (
    <div className="space-y-3 md:hidden">
      {transactions.map((transaction) => (
        <Card key={transaction.id} size="sm">
          <CardContent className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3 className="line-clamp-2 text-sm font-semibold text-foreground">{transaction.title}</h3>
                <p className="text-xs tabular-nums text-muted-foreground">{formatShortDate(transaction.date)}</p>
              </div>
              <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-destructive">
                - {formatCurrency(transaction.amount)}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
