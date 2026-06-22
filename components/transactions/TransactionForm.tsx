"use client";

import { useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Transaction, Account, Category, Tag } from "@/types/finance";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import { InlineCategorySelect } from "@/components/shared/InlineCategorySelect";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { TagPicker } from "@/components/shared/TagPicker";
import { Button } from "@/components/ui/button";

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
  const [availableCategories, setAvailableCategories] = useState(categories);
  const [availableTags, setAvailableTags] = useState(tags);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const contextAccounts = accounts.filter((account) => account.context === context);

  const handleTypeChange = (nextType: "income" | "expense") => {
    setType(nextType);
    setCategoryId("");
  };

  const handleContextChange = (nextContext: "personal" | "business") => {
    setContext(nextContext);
    setCategoryId("");
    setAccountId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const selectedCategory = availableCategories.find((c) => c.id === categoryId);
      await onSubmit({
        title,
        description: description.trim() || undefined,
        amount,
        type,
        date,
        context,
        categoryId: categoryId || undefined,
        category: selectedCategory?.name ?? title,
        accountId: accountId || undefined,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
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
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Observações, detalhes da fatura ou descrição completa"
          rows={3}
        />
      </div>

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
          <select id="account" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">Selecionar...</option>
            {contextAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>{acc.name}</option>
            ))}
          </select>
        </div>
      </div>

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
