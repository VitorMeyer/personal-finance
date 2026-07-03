"use client";

import { useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Transaction, Account, Category, Tag } from "@/types/finance";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import { InlineCategorySelect } from "@/components/shared/InlineCategorySelect";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { TagPicker } from "@/components/shared/TagPicker";
import { TEXT_LIMITS } from "@/lib/validations/limits";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Info } from "lucide-react";

type TransactionFormProps = {
  transaction?: Transaction;
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
  onSubmit: (data: CreateTransactionInput) => Promise<void>;
  onCancel: () => void;
};

export function TransactionForm({
  transaction,
  accounts,
  categories,
  tags,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const { context: globalContext } = useFinancialContext();
  const [title, setTitle] = useState(transaction?.title ?? "");
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [amount, setAmount] = useState(transaction?.amount ?? 0);
  const [type, setType] = useState<"income" | "expense">(transaction?.type ?? "expense");
  const [date, setDate] = useState(transaction?.date ?? new Date().toISOString().split("T")[0]);
  const [context, setContext] = useState<"personal" | "business">(transaction?.context ?? globalContext);
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "");
  const [accountId, setAccountId] = useState(transaction?.accountId ?? "");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(transaction?.tagIds ?? []);
  const [isRecurringIncome, setIsRecurringIncome] = useState(
    transaction?.type === "income" && Boolean(transaction.recurrence),
  );
  const [availableCategories, setAvailableCategories] = useState(categories);
  const [availableTags, setAvailableTags] = useState(tags);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [status, setStatus] = useState<"pending" | "paid" | "canceled">("paid");
  const [dueDate, setDueDate] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [creditCardBillId, setCreditCardBillId] = useState(transaction?.creditCardBillId ?? "");

  const contextAccounts = accounts.filter((account) => account.context === context);
  const selectedAccount = contextAccounts.find((account) => account.id === accountId);
  const isCreditCardAccount = selectedAccount?.type === "credit_card";

  const handleTypeChange = (nextType: "income" | "expense") => {
    setType(nextType);
    setCategoryId("");
    if (nextType !== "income") {
      setIsRecurringIncome(false);
    }
  };

  const handleContextChange = (nextContext: "personal" | "business") => {
    setContext(nextContext);
    setCategoryId("");
    setAccountId("");
    setCreditCardBillId("");
  };

  const handleAccountChange = (id: string) => {
    setAccountId(id);
    if (id) {
      const account = accounts.find((acc) => acc.id === id);
      if (account?.type !== "credit_card") {
        setCreditCardBillId("");
      }
    }
  };

  const handleStatusChange = (nextStatus: "pending" | "paid" | "canceled") => {
    setStatus(nextStatus);
    if (nextStatus === "pending") {
      setPaidAt("");
    }
    if (nextStatus === "paid") {
      setDueDate("");
    }
    if (nextStatus === "canceled") {
      setPaidAt("");
      setDueDate("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const selectedCategory = availableCategories.find((c) => c.id === categoryId);
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        amount,
        type,
        date,
        context,
        categoryId: categoryId || undefined,
        category: selectedCategory?.name ?? title,
        accountId: accountId || undefined,
        creditCardBillId: creditCardBillId || undefined,
        status: status !== "paid" ? status : undefined,
        dueDate: status === "pending" ? dueDate || undefined : undefined,
        paidAt: status === "paid" ? paidAt || undefined : undefined,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
        recurrence:
          type === "income" && isRecurringIncome
            ? { frequency: "monthly", interval: 1, startsAt: date }
            : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar transação");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="transactionForm">
      {error && <div className="formError" role="alert">{error}</div>}

      <div className="formGroup">
        <label htmlFor="title">Título</label>
        <input
          id="title"
          type="text"
          value={title}
          maxLength={TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Descrição da transação"
        />
      </div>

      <div className="formGroup">
        <label htmlFor="description">Descrição</label>
        <textarea
          id="description"
          value={description}
          maxLength={TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Observações, detalhes da fatura ou descrição completa"
          rows={3}
        />
        <p className="text-xs text-muted-foreground">
          {description.length}/{TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres
        </p>
      </div>

      {type === "income" ? (
        <div className="formGroup rounded-md border border-border bg-card p-4">
          <label htmlFor="recurringIncome" className="flex min-h-11 items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-medium">Renda recorrente</span>
              <span className="block text-sm text-muted-foreground">
                Repete este valor como previsão nos próximos meses.
              </span>
            </span>
            <input
              id="recurringIncome"
              type="checkbox"
              role="switch"
              checked={isRecurringIncome}
              onChange={(event) => setIsRecurringIncome(event.target.checked)}
              className="h-5 w-10 cursor-pointer accent-primary"
            />
          </label>
        </div>
      ) : null}

      <div className="formRow">
        <div className="formGroup">
          <label htmlFor="amount">Valor (R$)</label>
          <MoneyInput
            ariaLabel="Valor da transação em reais"
            className="w-full"
            id="amount"
            value={amount}
            onCommit={setAmount}
          />
        </div>

        <div className="formGroup">
          <label htmlFor="type">Tipo</label>
          <select id="type" value={type} onChange={(e) => handleTypeChange(e.target.value as "income" | "expense")}>
            <option value="expense">▽ Saída</option>
            <option value="income">△ Entrada</option>
          </select>
        </div>

        <div className="formGroup">
          <label htmlFor="date">Data</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="formRow">
        <div className="formGroup">
          <label htmlFor="context">Contexto</label>
          <select id="context" value={context} onChange={(e) => handleContextChange(e.target.value as "personal" | "business")}>
            <option value="personal">Pessoal</option>
            <option value="business">Empresa</option>
          </select>
        </div>

        <div className="formGroup">
          <label htmlFor="category">Categoria</label>
          <InlineCategorySelect
            categories={availableCategories}
            context={context}
            kind={type}
            selectId="category"
            value={categoryId}
            onCategoryCreated={(category) => setAvailableCategories((current) => [...current, category])}
            onChange={(category) => setCategoryId(category?.id ?? "")}
          />
        </div>

        <div className="formGroup">
          <label htmlFor="account">Conta</label>
          <select id="account" value={accountId} onChange={(e) => handleAccountChange(e.target.value)}>
            <option value="">Selecionar...</option>
            {contextAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>{acc.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="formRow">
        <div className="formGroup">
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(e) => handleStatusChange(e.target.value as "pending" | "paid" | "canceled")}>
            <option value="paid">Pago — dinheiro já saiu</option>
            <option value="pending">Pendente — aguardando pagamento</option>
            <option value="canceled">Cancelado — não impacta</option>
          </select>
        </div>

        {status === "pending" ? (
          <div className="formGroup">
            <label htmlFor="dueDate">Vencimento</label>
            <input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        ) : null}

        {status === "paid" ? (
          <div className="formGroup">
            <label htmlFor="paidAt">Data de pagamento</label>
            <input
              id="paidAt"
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
            />
          </div>
        ) : null}
      </div>

      <div className="rounded-md border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
        <div className="flex gap-3">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">Transação registra dinheiro que já entrou ou saiu.</p>
            <p className="text-muted-foreground">
              Contas futuras, boletos pendentes e renda esperada devem ser criados em Obrigações.
              Ao pagar ou receber por lá, o sistema cria a transação realizada e evita duplicar caixa.
            </p>
          </div>
        </div>
      </div>

      {status === "pending" ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-foreground">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">Pendente aqui não liquida obrigação.</p>
              <p className="text-muted-foreground">
                Use status pendente só para registrar item importado/projetado. Para promessa de pagamento ou recebimento,
                crie uma obrigação a pagar/receber.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {isCreditCardAccount ? (
        <div className="formGroup">
          <label htmlFor="creditCardBillId">Fatura do cartão</label>
          <input
            id="creditCardBillId"
            type="text"
            value={creditCardBillId}
            maxLength={TEXT_LIMITS.TEXTUAL_ID_MAX_LENGTH}
            onChange={(e) => setCreditCardBillId(e.target.value)}
            placeholder="ID da fatura (preenchido automaticamente)"
          />
          <p className="text-sm text-muted-foreground mt-1">Compra no cartão será vinculada à fatura. O consumo usa a data da compra; o orçamento usa o mês de pagamento da fatura.</p>
        </div>
      ) : null}

      <div className="formGroup">
        <label>Tags</label>
        <TagPicker
          tags={availableTags}
          selectedTagIds={selectedTagIds}
          onChange={setSelectedTagIds}
          onTagCreated={(tag) => setAvailableTags((current) => [...current, tag])}
        />
      </div>

      <div className="formActions">
        <Button type="button" variant="outline" onClick={onCancel} className="min-h-11 rounded-full px-6 text-sm font-semibold">
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting} className="min-h-11 rounded-full px-6 text-sm font-semibold">
          {isSubmitting ? "Salvando..." : transaction ? "Atualizar" : "Criar transação"}
        </Button>
      </div>
    </form>
  );
}
