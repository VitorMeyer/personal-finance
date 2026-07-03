"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Plus, Search, XCircle } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/components/dashboard/formatters";
import { ObligationForm, type ObligationFormData } from "@/components/obligations/ObligationForm";
import { ObligationSettlementSheet, type ObligationSettlementData } from "@/components/obligations/ObligationSettlementSheet";
import { ObligationUrgencyBadge } from "@/components/obligations/ObligationUrgencyBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sortByUrgency } from "@/lib/finance/obligations";
import type { Account, Category, Obligation, ObligationStatus, ObligationType } from "@/types/finance";

type ObligationsPageClientProps = {
  initialAccounts: Account[];
  initialCategories: Category[];
  initialObligations: Obligation[];
};

type TypeFilter = "all" | ObligationType;
type StatusFilter = "all" | ObligationStatus | "overdue";

const typeLabels: Record<ObligationType, string> = {
  payable: "A pagar",
  receivable: "A receber",
};

const statusLabels: Record<StatusFilter, string> = {
  all: "Todos",
  pending: "Pendente",
  paid: "Pago",
  canceled: "Cancelado",
  overdue: "Atrasado",
};

const statusVariants: Record<ObligationStatus, "default" | "secondary" | "outline"> = {
  pending: "secondary",
  paid: "default",
  canceled: "outline",
};

const formatShortDate = (value?: string | null) => {
  if (!value) return "—";
  const [datePart] = value.split("T");
  const [year, month, day] = datePart.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year.slice(-2)}`;
};

const getMonthKey = (value: string) => value.slice(0, 7);

const formatMonth = (monthKey: string) => {
  const [year, month] = monthKey.split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(date);
};

const isOverdue = (obligation: Obligation, today: string) => (
  obligation.status === "pending" && obligation.dueDate.slice(0, 10) < today
);

const getErrorMessage = async (response: Response, fallback: string) => {
  const payload = await response.json().catch(() => null) as { error?: string } | null;
  return payload?.error ?? fallback;
};

const toRecurrence = (data: ObligationFormData) => (
  data.isRecurring
    ? { frequency: "monthly" as const, startsAt: data.dueDate }
    : undefined
);

export function ObligationsPageClient({
  initialAccounts,
  initialCategories,
  initialObligations,
}: ObligationsPageClientProps) {
  const router = useRouter();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [obligations, setObligations] = useState(initialObligations);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingObligation, setEditingObligation] = useState<Obligation | undefined>();
  const [settlementObligation, setSettlementObligation] = useState<Obligation | null>(null);
  const [cancelObligation, setCancelObligation] = useState<Obligation | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const categoryById = useMemo(
    () => new Map(initialCategories.map((category) => [category.id, category.name])),
    [initialCategories],
  );
  const accountById = useMemo(
    () => new Map(initialAccounts.map((account) => [account.id, account.name])),
    [initialAccounts],
  );

  const filtered = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const result = obligations
      .filter((obligation) => typeFilter === "all" || obligation.type === typeFilter)
      .filter((obligation) => {
        if (statusFilter === "all") return true;
        if (statusFilter === "overdue") return isOverdue(obligation, today);
        return obligation.status === statusFilter;
      })
      .filter((obligation) => !monthFilter || getMonthKey(obligation.dueDate) === monthFilter)
      .filter((obligation) => {
        if (!normalizedSearch) return true;
        const category = obligation.categoryId ? categoryById.get(obligation.categoryId) : "";
        return [obligation.title, obligation.description, category]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(normalizedSearch));
      });

    return sortByUrgency(result, today);
  }, [categoryById, monthFilter, obligations, search, statusFilter, today, typeFilter]);

  const grouped = useMemo(() => {
    const groups = new Map<string, Obligation[]>();
    filtered.forEach((obligation) => {
      const key = getMonthKey(obligation.dueDate);
      groups.set(key, [...(groups.get(key) ?? []), obligation]);
    });
    return Array.from(groups.entries()).sort(([left], [right]) => left.localeCompare(right));
  }, [filtered]);

  const upsertObligation = (obligation: Obligation) => {
    setObligations((current) => {
      const exists = current.some((item) => item.id === obligation.id);
      return exists
        ? current.map((item) => (item.id === obligation.id ? obligation : item))
        : [obligation, ...current];
    });
    router.refresh();
  };

  const openCreate = () => {
    setEditingObligation(undefined);
    setError("");
    setFormOpen(true);
  };

  const openEdit = (obligation: Obligation) => {
    setEditingObligation(obligation);
    setError("");
    setFormOpen(true);
  };

  const handleSave = async (data: ObligationFormData) => {
    const body = {
      title: data.title,
      type: data.type,
      amount: data.amount,
      categoryId: data.categoryId,
      accountId: data.accountId,
      dueDate: data.dueDate,
      status: data.status,
      recurrence: toRecurrence(data),
      description: data.description,
      source: "manual",
    };
    const url = editingObligation ? `/api/obligations/${editingObligation.id}` : "/api/obligations";
    const response = await apiFetch(url, {
      method: editingObligation ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response, "Erro ao salvar obrigação"));
    }

    const obligation = await response.json() as Obligation;
    upsertObligation(obligation);
    setFormOpen(false);
    setEditingObligation(undefined);
  };

  const handleSettle = async (data: ObligationSettlementData) => {
    if (!settlementObligation) return;
    const response = await apiFetch(`/api/obligations/${settlementObligation.id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response, "Erro ao liquidar obrigação"));
    }

    const obligation = await response.json() as Obligation;
    upsertObligation(obligation);
    setSettlementObligation(null);
  };

  const handleCancel = async () => {
    if (!cancelObligation) return;
    setIsSubmitting(true);
    setError("");

    const response = await apiFetch(`/api/obligations/${cancelObligation.id}/cancel`, { method: "POST" });
    if (!response.ok) {
      setError(await getErrorMessage(response, "Erro ao cancelar obrigação"));
      setIsSubmitting(false);
      return;
    }

    const obligation = await response.json() as Obligation;
    upsertObligation(obligation);
    setCancelObligation(null);
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas a pagar e receber</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre compromissos futuros, acompanhe vencimentos e liquide sem duplicar caixa.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" aria-hidden="true" />
          Nova obrigação
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                className="pl-9"
                placeholder="Buscar por nome, observação ou categoria"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as TypeFilter)}>
              <SelectTrigger aria-label="Tipo de obrigação">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="payable">A pagar</SelectItem>
                <SelectItem value="receivable">A receber</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
              <SelectTrigger aria-label="Status da obrigação">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="paid">Pago</SelectItem>
                <SelectItem value="canceled">Cancelado</SelectItem>
                <SelectItem value="overdue">Atrasado</SelectItem>
              </SelectContent>
            </Select>
            <Input
              aria-label="Filtrar por mês"
              type="month"
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {grouped.length ? (
        <div className="space-y-6">
          {grouped.map(([month, items]) => (
            <section key={month} className="space-y-3" aria-label={`Obrigações de ${formatMonth(month)}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold capitalize">{formatMonth(month)}</h2>
                <Badge variant="outline">{items.length} itens</Badge>
              </div>

              <MobileObligationsList
                accountById={accountById}
                categoryById={categoryById}
                obligations={items}
                today={today}
                onCancel={setCancelObligation}
                onEdit={openEdit}
                onSettle={setSettlementObligation}
              />

              <DesktopObligationsTable
                accountById={accountById}
                categoryById={categoryById}
                obligations={items}
                today={today}
                onCancel={setCancelObligation}
                onEdit={openEdit}
                onSettle={setSettlementObligation}
              />
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm font-medium">Nenhuma obrigação encontrada.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajuste os filtros ou crie uma nova conta a pagar/receber.
          </p>
        </div>
      )}

      <ObligationForm
        accounts={initialAccounts}
        categories={initialCategories}
        obligation={editingObligation}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingObligation(undefined);
        }}
        onSave={handleSave}
      />

      {settlementObligation ? (
        <ObligationSettlementSheet
          accounts={initialAccounts}
          obligation={settlementObligation}
          open={Boolean(settlementObligation)}
          onOpenChange={(open) => !open && setSettlementObligation(null)}
          onSettle={handleSettle}
        />
      ) : null}

      <Sheet open={Boolean(cancelObligation)} onOpenChange={(open) => !open && setCancelObligation(null)}>
        <SheetContent side="right" className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Cancelar obrigação</SheetTitle>
            <SheetDescription>
              Esta obrigação sai dos cálculos futuros. Transações já realizadas não são removidas.
            </SheetDescription>
          </SheetHeader>
          {error ? <p className="px-6 pt-4 text-sm text-destructive">{error}</p> : null}
          <SheetFooter className="mt-6">
            <Button variant="outline" disabled={isSubmitting} onClick={() => setCancelObligation(null)}>
              Voltar
            </Button>
            <Button variant="destructive" disabled={isSubmitting} onClick={handleCancel}>
              {isSubmitting ? "Cancelando..." : "Cancelar obrigação"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function DesktopObligationsTable({
  accountById,
  categoryById,
  obligations,
  today,
  onCancel,
  onEdit,
  onSettle,
}: ObligationListProps) {
  return (
    <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Urgência</TableHead>
            <TableHead>Nome</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Conta</TableHead>
            <TableHead className="text-right">Valor</TableHead>
            <TableHead>Vencimento</TableHead>
            <TableHead>Pagamento</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {obligations.map((obligation) => (
            <ObligationTableRow
              key={obligation.id}
              accountName={obligation.accountId ? accountById.get(obligation.accountId) : undefined}
              categoryName={obligation.categoryId ? categoryById.get(obligation.categoryId) : undefined}
              obligation={obligation}
              today={today}
              onCancel={() => onCancel(obligation)}
              onEdit={() => onEdit(obligation)}
              onSettle={() => onSettle(obligation)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ObligationTableRow({
  accountName,
  categoryName,
  obligation,
  today,
  onCancel,
  onEdit,
  onSettle,
}: {
  accountName?: string;
  categoryName?: string;
  obligation: Obligation;
  today: string;
  onCancel: () => void;
  onEdit: () => void;
  onSettle: () => void;
}) {
  const isReceivable = obligation.type === "receivable";

  return (
    <TableRow>
      <TableCell>
        <ObligationUrgencyBadge obligation={obligation} today={today} showIcon showLabel />
      </TableCell>
      <TableCell className="max-w-56 truncate font-medium">{obligation.title}</TableCell>
      <TableCell>
        <Badge variant="outline">{typeLabels[obligation.type]}</Badge>
      </TableCell>
      <TableCell className="text-muted-foreground">{categoryName ?? "—"}</TableCell>
      <TableCell className="text-muted-foreground">{accountName ?? "—"}</TableCell>
      <TableCell className={`text-right font-semibold tabular-nums ${isReceivable ? "text-primary" : "text-destructive"}`}>
        {isReceivable ? "+ " : "- "}
        {formatCurrency(obligation.amount)}
      </TableCell>
      <TableCell className="tabular-nums text-muted-foreground">{formatShortDate(obligation.dueDate)}</TableCell>
      <TableCell className="tabular-nums text-muted-foreground">{formatShortDate(obligation.paidAt)}</TableCell>
      <TableCell>
        <Badge variant={statusVariants[obligation.status]}>{statusLabels[obligation.status]}</Badge>
      </TableCell>
      <TableCell>
        <ObligationActions obligation={obligation} onCancel={onCancel} onEdit={onEdit} onSettle={onSettle} />
      </TableCell>
    </TableRow>
  );
}

type ObligationListProps = {
  accountById: Map<string, string>;
  categoryById: Map<string, string>;
  obligations: Obligation[];
  today: string;
  onCancel: (obligation: Obligation) => void;
  onEdit: (obligation: Obligation) => void;
  onSettle: (obligation: Obligation) => void;
};

function MobileObligationsList({
  accountById,
  categoryById,
  obligations,
  today,
  onCancel,
  onEdit,
  onSettle,
}: ObligationListProps) {
  return (
    <div className="space-y-3 md:hidden">
      {obligations.map((obligation) => (
        <MobileObligationCard
          key={obligation.id}
          accountName={obligation.accountId ? accountById.get(obligation.accountId) : undefined}
          categoryName={obligation.categoryId ? categoryById.get(obligation.categoryId) : undefined}
          obligation={obligation}
          today={today}
          onCancel={() => onCancel(obligation)}
          onEdit={() => onEdit(obligation)}
          onSettle={() => onSettle(obligation)}
        />
      ))}
    </div>
  );
}

function MobileObligationCard({
  accountName,
  categoryName,
  obligation,
  today,
  onCancel,
  onEdit,
  onSettle,
}: {
  accountName?: string;
  categoryName?: string;
  obligation: Obligation;
  today: string;
  onCancel: () => void;
  onEdit: () => void;
  onSettle: () => void;
}) {
  const isReceivable = obligation.type === "receivable";

  return (
    <Card size="sm" className={isOverdue(obligation, today) ? "bg-destructive/5" : undefined}>
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <ObligationUrgencyBadge obligation={obligation} today={today} showIcon showLabel />
            <div>
              <h3 className="truncate text-sm font-semibold text-foreground">{obligation.title}</h3>
              <p className="text-xs text-muted-foreground">
                {typeLabels[obligation.type]} · {categoryName ?? "Sem categoria"}
              </p>
            </div>
          </div>
          <p className={`shrink-0 text-right text-sm font-semibold tabular-nums ${isReceivable ? "text-primary" : "text-destructive"}`}>
            {isReceivable ? "+ " : "- "}
            {formatCurrency(obligation.amount)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <InfoBlock label="Vencimento" value={formatShortDate(obligation.dueDate)} />
          <InfoBlock label="Pagamento" value={formatShortDate(obligation.paidAt)} />
          <InfoBlock label="Conta" value={accountName ?? "—"} />
          <InfoBlock label="Status" value={statusLabels[obligation.status]} />
        </div>

        <ObligationActions obligation={obligation} onCancel={onCancel} onEdit={onEdit} onSettle={onSettle} />
      </CardContent>
    </Card>
  );
}

function ObligationActions({
  obligation,
  onCancel,
  onEdit,
  onSettle,
}: {
  obligation: Obligation;
  onCancel: () => void;
  onEdit: () => void;
  onSettle: () => void;
}) {
  const actionLabel = obligation.type === "receivable" ? "Receber" : "Pagar";

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {obligation.status === "pending" ? (
        <Button size="sm" variant="outline" onClick={onSettle}>
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          {actionLabel}
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" onClick={onEdit}>
        <Pencil className="size-3.5" aria-hidden="true" />
        Editar
      </Button>
      {obligation.status === "pending" ? (
        <Button size="sm" variant="ghost" onClick={onCancel}>
          <XCircle className="size-3.5" aria-hidden="true" />
          Cancelar
        </Button>
      ) : null}
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 truncate font-medium tabular-nums text-foreground">{value}</p>
    </div>
  );
}
