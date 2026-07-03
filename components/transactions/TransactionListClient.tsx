"use client";

import Link from "next/link";
import { Pencil, Repeat, Trash2, WalletCards, AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { filterTransactions, type TransactionFilters } from "@/lib/finance/filters";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import type { Account, Category, Tag, Transaction } from "@/types/finance";
import { formatCurrency } from "@/components/dashboard/formatters";
import { TransactionForm } from "./TransactionForm";

type TransactionListClientProps = {
  initialTransactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
};

type DashboardView = "consumption" | "budget" | "cashflow";

type ObligationOrigin = {
  title: string;
  type: "payable" | "receivable";
};

const viewLabels: Record<DashboardView, string> = {
  consumption: "Consumo",
  budget: "Orçamento",
  cashflow: "Caixa",
};

const formatShortDate = (value: string) => {
  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
};

const getInstallmentText = (transaction: Transaction) => {
  if (!transaction.installment) {
    return "—";
  }

  return `${transaction.installment.current}/${transaction.installment.total}`;
};

const getDescription = (transaction: Transaction) =>
  transaction.description?.trim() || "Sem descrição cadastrada.";

const getObligationOrigin = (transaction: Transaction): ObligationOrigin | undefined => {
  if (transaction.obligationOrigin) return transaction.obligationOrigin;
  if (transaction.title.startsWith("Pagamento: ")) {
    return { title: transaction.title.replace("Pagamento: ", ""), type: "payable" };
  }
  if (transaction.title.startsWith("Recebimento: ")) {
    return { title: transaction.title.replace("Recebimento: ", ""), type: "receivable" };
  }
  return undefined;
};

const obligationOriginLabel = (origin: ObligationOrigin) => (
  origin.type === "receivable" ? "Recebido de obrigação" : "Pago de obrigação"
);
const PAGE_SIZE = 20;

export function TransactionListClient({
  initialTransactions,
  accounts,
  categories,
  tags,
}: TransactionListClientProps) {
  const router = useRouter();
  const { context } = useFinancialContext();
  const [filters] = useState<TransactionFilters>({ context });
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [view, setView] = useState<DashboardView>("consumption");
  const [transactions, setTransactions] = useState(initialTransactions);

  const fetchByView = async (nextView: DashboardView) => {
    setView(nextView);
    if (nextView === "consumption") {
      setTransactions(initialTransactions);
      return;
    }
    const today = new Date();
    const response = await apiFetch(
      `/api/transactions?view=${nextView}&year=${today.getUTCFullYear()}&month=${today.getUTCMonth() + 1}`,
    );
    if (response.ok) {
      const json = (await response.json()) as { view: string; data: unknown };
      if (json.view === "budget") {
        setTransactions([]);
      } else if (json.view === "cashflow") {
        setTransactions([]);
      }
    }
  };

  const filtered = view === "consumption"
    ? filterTransactions(transactions, { ...filters, context }).sort(
        (left, right) => new Date(right.date).getTime() - new Date(left.date).getTime(),
      )
    : [];

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleTransactions = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const getCategoryName = (transaction: Transaction) => {
    if (!transaction.categoryId) {
      return transaction.category;
    }

    return categories.find((category) => category.id === transaction.categoryId)?.name ?? transaction.category;
  };

  const handleUpdate = async (data: CreateTransactionInput) => {
    if (!editingTransaction) {
      return;
    }

    const response = await apiFetch(`/api/transactions/${editingTransaction.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao atualizar transação");
    }

    setEditingTransaction(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!editingTransaction) {
      return;
    }

    setIsDeleting(true);
    const response = await apiFetch(`/api/transactions/${editingTransaction.id}`, { method: "DELETE" });
    setIsDeleting(false);

    if (response.ok) {
      setEditingTransaction(null);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Transações · {context === "business" ? "Empresa" : "Pessoal"}</h1>
          <p className="text-sm text-muted-foreground">Acompanhe entradas, saídas, recorrências e parcelas.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Contexto ativo: <span className="font-medium text-foreground">{context === "business" ? "Empresa" : "Pessoal"}</span>
          </p>
        </div>
        <Button asChild>
          <Link href="/transactions/new">+ Nova transação</Link>
        </Button>
      </div>

      <Tabs value={view} onValueChange={(value) => fetchByView(value as DashboardView)}>
        <div className="flex items-center gap-2">
          <TabsList>
            <TabsTrigger value="consumption">{viewLabels.consumption}</TabsTrigger>
            <TabsTrigger value="budget">{viewLabels.budget}</TabsTrigger>
            <TabsTrigger value="cashflow">{viewLabels.cashflow}</TabsTrigger>
          </TabsList>
          <Badge variant="secondary" className="ml-2">
            {view === "consumption" ? "Data da compra" : view === "budget" ? "Mês de pagamento" : "Entrada/saída real"}
          </Badge>
        </div>
      </Tabs>

      <MobileTransactionList
        categories={categories}
        transactions={visibleTransactions}
        view={view}
        onEdit={setEditingTransaction}
      />

      <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Data</TableHead>
              <TableHead>Fatura</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="w-28">Parcelas</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead className="w-16 text-right">Editar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {view === "consumption" && filtered.length ? (
              visibleTransactions.map((transaction) => {
                const isIncome = transaction.type === "income";
                const description = getDescription(transaction);
                const obligationOrigin = getObligationOrigin(transaction);

                return (
                  <TableRow key={transaction.id}>
                    <TableCell className="font-medium tabular-nums text-muted-foreground">
                      {formatShortDate(transaction.date)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-start gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-medium">
                            <span className="truncate">{transaction.title}</span>
                            {transaction.recurrence && <Repeat className="size-3.5 text-primary" aria-label="Recorrente" />}
                            {transaction.installment && <WalletCards className="size-3.5 text-muted-foreground" aria-label="Parcelado" />}
                            {obligationOrigin ? (
                              <Badge variant="secondary" className="gap-1">
                                <AlertTriangle className="size-3" aria-hidden="true" />
                                {obligationOriginLabel(obligationOrigin)}
                              </Badge>
                            ) : null}
                            {transaction.creditCardBillId && (
                              <Link
                                href={`/credit-card-bills/${transaction.creditCardBillId}`}
                                className="text-xs text-muted-foreground hover:text-primary underline-offset-4 hover:underline"
                              >
                                Cartão
                              </Link>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {getCategoryName(transaction)}
                            {obligationOrigin ? ` · Origem: ${obligationOrigin.title}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className={`text-right font-semibold tabular-nums ${isIncome ? "text-primary" : "text-destructive"}`}>
                      {isIncome ? "+" : "-"} {formatCurrency(transaction.amount)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{getInstallmentText(transaction)}</TableCell>
                    <TableCell className="max-w-[220px]">
                      <HoverCard openDelay={150} closeDelay={100}>
                        <HoverCardTrigger asChild>
                          <button type="button" className="block max-w-full truncate text-left text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                            {description}
                          </button>
                        </HoverCardTrigger>
                        <HoverCardContent align="start" className="max-w-sm text-sm">
                          {description}
                        </HoverCardContent>
                      </HoverCard>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" type="button" onClick={() => setEditingTransaction(transaction)}>
                        <Pencil className="size-4" aria-hidden="true" />
                        <span className="sr-only">Editar transação</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                  {view !== "consumption"
                    ? `Visão de ${viewLabels[view]} disponível no dashboard financeiro.`
                    : "Nenhuma transação encontrada."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {view === "consumption" && filtered.length > PAGE_SIZE ? <TablePagination page={page} pageCount={pageCount} onPageChange={setPage} /> : null}

      <Drawer direction="right" open={Boolean(editingTransaction)} onOpenChange={(open) => !open && setEditingTransaction(null)}>
        <DrawerContent className="overflow-y-auto sm:max-w-xl">
          <DrawerHeader>
            <DrawerTitle>Editar transação</DrawerTitle>
            <DrawerDescription>Atualize os dados ou exclua este item.</DrawerDescription>
          </DrawerHeader>
          {editingTransaction && (
            <div className="px-4 pb-4">
              <TransactionForm
                transaction={editingTransaction}
                accounts={accounts}
                categories={categories}
                tags={tags}
                onSubmit={handleUpdate}
                onCancel={() => setEditingTransaction(null)}
              />
            </div>
          )}
          <DrawerFooter className="border-t">
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={!editingTransaction || isDeleting}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {isDeleting ? "Excluindo..." : "Excluir transação"}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function MobileTransactionList({
  categories,
  transactions,
  view,
  onEdit,
}: {
  categories: Category[];
  transactions: Transaction[];
  view: DashboardView;
  onEdit: (transaction: Transaction) => void;
}) {
  if (view !== "consumption") {
    return (
      <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground md:hidden">
        Visão de {viewLabels[view]} disponível no dashboard financeiro.
      </div>
    );
  }

  if (!transactions.length) {
    return (
      <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground md:hidden">
        Nenhuma transação encontrada.
      </div>
    );
  }

  return (
    <div className="space-y-3 md:hidden">
      {transactions.map((transaction) => (
        <MobileTransactionCard
          key={transaction.id}
          categoryName={getMobileCategoryName(transaction, categories)}
          transaction={transaction}
          onEdit={() => onEdit(transaction)}
        />
      ))}
    </div>
  );
}

function MobileTransactionCard({
  categoryName,
  transaction,
  onEdit,
}: {
  categoryName: string;
  transaction: Transaction;
  onEdit: () => void;
}) {
  const isIncome = transaction.type === "income";
  const description = getDescription(transaction);
  const obligationOrigin = getObligationOrigin(transaction);

  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs tabular-nums text-muted-foreground">{formatShortDate(transaction.date)}</p>
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate text-sm font-semibold text-foreground">{transaction.title}</h2>
              {transaction.recurrence && <Repeat className="size-3.5 shrink-0 text-primary" aria-label="Recorrente" />}
              {transaction.installment && <WalletCards className="size-3.5 shrink-0 text-muted-foreground" aria-label="Parcelado" />}
            </div>
            <p className="truncate text-xs text-muted-foreground">{categoryName}</p>
          </div>
          <p className={`shrink-0 text-right text-sm font-semibold tabular-nums ${isIncome ? "text-primary" : "text-destructive"}`}>
            {isIncome ? "+" : "-"} {formatCurrency(transaction.amount)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="secondary">Parcelas: {getInstallmentText(transaction)}</Badge>
          {obligationOrigin ? (
            <Badge variant="secondary" className="gap-1">
              <AlertTriangle className="size-3" aria-hidden="true" />
              {obligationOriginLabel(obligationOrigin)}
            </Badge>
          ) : null}
          {transaction.creditCardBillId ? (
            <Button asChild variant="link" size="sm" className="min-h-0 p-0 md:h-auto">
              <Link href={`/credit-card-bills/${transaction.creditCardBillId}`}>Cartão</Link>
            </Button>
          ) : null}
        </div>

        <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>
        {obligationOrigin ? (
          <p className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
            Origem: obrigação “{obligationOrigin.title}”. Esta transação foi criada ao pagar/receber a obrigação.
          </p>
        ) : null}

        <Button variant="outline" className="w-full" type="button" onClick={onEdit}>
          <Pencil className="size-4" aria-hidden="true" />
          Editar transação
        </Button>
      </CardContent>
    </Card>
  );
}

function getMobileCategoryName(transaction: Transaction, categories: Category[]) {
  if (!transaction.categoryId) {
    return transaction.category;
  }

  return categories.find((category) => category.id === transaction.categoryId)?.name ?? transaction.category;
}

function TablePagination({ page, pageCount, onPageChange }: { page: number; pageCount: number; onPageChange: (page: number) => void }) {
  return (
    <div className="flex items-center justify-end gap-3 text-sm text-muted-foreground">
      <span>Página {page} de {pageCount}</span>
      <Button disabled={page <= 1} variant="outline" onClick={() => onPageChange(page - 1)}>Anterior</Button>
      <Button disabled={page >= pageCount} variant="outline" onClick={() => onPageChange(page + 1)}>Próxima</Button>
    </div>
  );
}
