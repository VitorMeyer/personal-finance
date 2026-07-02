"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deriveObligationState } from "@/lib/finance/obligations";
import { formatCurrency } from "@/components/dashboard/formatters";
import type { Obligation } from "@/types/finance";

type ObligationsPageClientProps = {
  initialObligations: Obligation[];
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

const statusLabels: Record<Obligation["status"] | "overdue", string> = {
  pending: "Pendente",
  paid: "Pago",
  canceled: "Cancelado",
  overdue: "Atrasado",
};

const typeLabels: Record<Obligation["type"], string> = {
  payable: "A pagar",
  receivable: "A receber",
};

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  paid: "default",
  canceled: "outline",
  overdue: "destructive",
};

export function ObligationsPageClient({ initialObligations }: ObligationsPageClientProps) {
  const router = useRouter();
  const [obligations] = useState(initialObligations);
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedObligation, setSelectedObligation] = useState<Obligation | null>(null);
  const [paidAt, setPaidAt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toISOString().slice(0, 10);

  const filtered = obligations
    .filter((obligation) => !typeFilter || obligation.type === typeFilter)
    .filter((obligation) => !statusFilter || obligation.status === statusFilter)
    .sort((left, right) => new Date(right.dueDate).getTime() - new Date(left.dueDate).getTime());

  const openPayDialog = (obligation: Obligation) => {
    setSelectedObligation(obligation);
    setPaidAt(new Date().toISOString().split("T")[0]);
    setPayDialogOpen(true);
  };

  const handlePay = async () => {
    if (!selectedObligation) return;
    setIsSubmitting(true);
    setError("");

    const response = await apiFetch(`/api/obligations/${selectedObligation.id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paidAt }),
    });

    if (!response.ok) {
      const err = await response.json();
      setError(err.error ?? "Erro ao pagar obrigação");
    } else {
      setPayDialogOpen(false);
      router.refresh();
    }
    setIsSubmitting(false);
  };

  const openCancelDialog = (obligation: Obligation) => {
    setSelectedObligation(obligation);
    setCancelDialogOpen(true);
  };

  const handleCancel = async () => {
    if (!selectedObligation) return;
    setIsSubmitting(true);
    setError("");

    const response = await apiFetch(`/api/obligations/${selectedObligation.id}/cancel`, {
      method: "POST",
    });

    if (!response.ok) {
      const err = await response.json();
      setError(err.error ?? "Erro ao cancelar obrigação");
    } else {
      setCancelDialogOpen(false);
      router.refresh();
    }
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas a pagar e receber</h1>
          <p className="text-sm text-muted-foreground">Acompanhe seus compromissos financeiros.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-36" aria-label="Tipo de obrigação">
            <SelectValue placeholder="Todos os tipos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Todos</SelectItem>
            <SelectItem value="payable">A pagar</SelectItem>
            <SelectItem value="receivable">A receber</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40" aria-label="Status">
            <SelectValue placeholder="Todos os status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Todos</SelectItem>
            <SelectItem value="pending">Pendente</SelectItem>
            <SelectItem value="paid">Pago</SelectItem>
            <SelectItem value="canceled">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <MobileObligationsList
        obligations={filtered}
        today={today}
        onCancel={openCancelDialog}
        onPay={openPayDialog}
      />

      <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Status</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Pagamento</TableHead>
              <TableHead className="w-28 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length ? (
              filtered.map((obligation) => {
                const state = deriveObligationState(obligation, today);
                const displayStatus = state.displayStatus as keyof typeof statusLabels;
                const isExpense = obligation.type === "payable";

                return (
                  <TableRow key={obligation.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {state.isOverdue ? (
                          <AlertTriangle className="size-4 text-destructive" aria-label="Atrasado" />
                        ) : obligation.status === "paid" ? (
                          <CheckCircle2 className="size-4 text-primary" aria-label="Pago" />
                        ) : obligation.status === "canceled" ? (
                          <XCircle className="size-4 text-muted-foreground" aria-label="Cancelado" />
                        ) : null}
                        <Badge variant={statusVariants[displayStatus] ?? "secondary"}>
                          {statusLabels[displayStatus] ?? displayStatus}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{typeLabels[obligation.type]}</span>
                    </TableCell>
                    <TableCell className={`text-right font-semibold tabular-nums ${isExpense ? "text-destructive" : "text-primary"}`}>
                      {isExpense ? "-" : "+"} {formatCurrency(obligation.amount)}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {formatShortDate(obligation.dueDate)}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {obligation.paidAt ? formatShortDate(obligation.paidAt) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {obligation.status === "pending" ? (
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openPayDialog(obligation)}
                          >
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            <span className="hidden md:inline ml-1">Pagar</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openCancelDialog(obligation)}
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            <span className="hidden md:inline ml-1">Cancelar</span>
                          </Button>
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                  Nenhuma obrigação encontrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Drawer direction="right" open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DrawerContent className="overflow-y-auto sm:max-w-xl">
          <DrawerHeader>
            <DrawerTitle>Marcar como paga</DrawerTitle>
            <DrawerDescription>Informe a data de pagamento desta obrigação.</DrawerDescription>
          </DrawerHeader>
          {error ? <p className="px-4 text-sm text-destructive">{error}</p> : null}
          <div className="px-4 pb-4">
            <div>
              <label htmlFor="payPaidAt" className="text-sm font-medium">Data de pagamento</label>
              <input
                id="payPaidAt"
                type="date"
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
              />
            </div>
          </div>
          <DrawerFooter>
            <Button variant="outline" onClick={() => setPayDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handlePay} disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : "Confirmar pagamento"}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <Drawer direction="right" open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DrawerContent className="overflow-y-auto sm:max-w-xl">
          <DrawerHeader>
            <DrawerTitle>Cancelar obrigação</DrawerTitle>
            <DrawerDescription>Tem certeza que deseja cancelar esta obrigação? Ela não será considerada nos cálculos de orçamento e caixa.</DrawerDescription>
          </DrawerHeader>
          {error ? <p className="px-4 text-sm text-destructive">{error}</p> : null}
          <DrawerFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>Voltar</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={isSubmitting}>
              {isSubmitting ? "Cancelando..." : "Sim, cancelar"}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function MobileObligationsList({
  obligations,
  today,
  onCancel,
  onPay,
}: {
  obligations: Obligation[];
  today: string;
  onCancel: (obligation: Obligation) => void;
  onPay: (obligation: Obligation) => void;
}) {
  if (!obligations.length) {
    return (
      <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground md:hidden">
        Nenhuma obrigação encontrada.
      </div>
    );
  }

  return (
    <div className="space-y-3 md:hidden">
      {obligations.map((obligation) => (
        <MobileObligationCard
          key={obligation.id}
          obligation={obligation}
          today={today}
          onCancel={() => onCancel(obligation)}
          onPay={() => onPay(obligation)}
        />
      ))}
    </div>
  );
}

function MobileObligationCard({
  obligation,
  today,
  onCancel,
  onPay,
}: {
  obligation: Obligation;
  today: string;
  onCancel: () => void;
  onPay: () => void;
}) {
  const state = deriveObligationState(obligation, today);
  const displayStatus = state.displayStatus as keyof typeof statusLabels;
  const isExpense = obligation.type === "payable";

  return (
    <Card className={state.isOverdue ? "bg-destructive/5" : undefined} size="sm">
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {renderStatusIcon(obligation, state.isOverdue)}
              <Badge variant={statusVariants[displayStatus] ?? "secondary"}>
                {statusLabels[displayStatus] ?? displayStatus}
              </Badge>
            </div>
            <h2 className="text-sm font-semibold text-foreground">{typeLabels[obligation.type]}</h2>
          </div>
          <p className={`shrink-0 text-right text-sm font-semibold tabular-nums ${isExpense ? "text-destructive" : "text-primary"}`}>
            {isExpense ? "-" : "+"} {formatCurrency(obligation.amount)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <InfoBlock label="Vencimento" value={formatShortDate(obligation.dueDate)} />
          <InfoBlock label="Pagamento" value={obligation.paidAt ? formatShortDate(obligation.paidAt) : "—"} />
        </div>

        {obligation.status === "pending" ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={onPay}>
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Pagar
            </Button>
            <Button variant="ghost" onClick={onCancel}>
              <XCircle className="size-4" aria-hidden="true" />
              Cancelar
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium tabular-nums text-foreground">{value}</p>
    </div>
  );
}

function renderStatusIcon(obligation: Obligation, isOverdue: boolean) {
  if (isOverdue) return <AlertTriangle className="size-4 text-destructive" aria-label="Atrasado" />;
  if (obligation.status === "paid") return <CheckCircle2 className="size-4 text-primary" aria-label="Pago" />;
  if (obligation.status === "canceled") return <XCircle className="size-4 text-muted-foreground" aria-label="Cancelado" />;
  return null;
}
