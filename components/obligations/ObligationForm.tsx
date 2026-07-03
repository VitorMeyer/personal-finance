"use client";

import { useState } from "react";
import type { Account, Category, Obligation, ObligationStatus, ObligationType } from "@/types/finance";
import { useFinancialContext } from "@/components/financial-context-provider";
import { InlineCategorySelect } from "@/components/shared/InlineCategorySelect";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { TEXT_LIMITS } from "@/lib/validations/limits";
import { Button } from "@/components/ui/button";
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

export type ObligationFormData = {
  title: string;
  type: ObligationType;
  amount: number;
  categoryId?: string;
  accountId?: string;
  dueDate: string;
  status: ObligationStatus;
  isRecurring: boolean;
  description?: string;
};

type ObligationFormProps = {
  obligation?: Obligation;
  accounts: Account[];
  categories: Category[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: ObligationFormData) => Promise<void>;
};

export function ObligationForm({
  obligation,
  accounts,
  categories,
  open,
  onOpenChange,
  onSave,
}: ObligationFormProps) {
  const { context: globalContext } = useFinancialContext();
  const [title, setTitle] = useState(obligation?.title ?? "");
  const [type, setType] = useState<ObligationType>(obligation?.type ?? "payable");
  const [amount, setAmount] = useState(obligation?.amount ?? 0);
  const [categoryId, setCategoryId] = useState(obligation?.categoryId ?? "");
  const [accountId, setAccountId] = useState(obligation?.accountId ?? "");
  const [dueDate, setDueDate] = useState(obligation?.dueDate ?? "");
  const [status, setStatus] = useState<ObligationStatus>(obligation?.status ?? "pending");
  const [isRecurring, setIsRecurring] = useState(Boolean(obligation?.recurrence));
  const [description, setDescription] = useState(obligation?.description ?? "");
  const [availableCategories, setAvailableCategories] = useState(categories);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const typeKind = type === "payable" ? "expense" : "income";

  const handleTypeChange = (nextType: ObligationType) => {
    setType(nextType);
    setCategoryId("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Nome é obrigatório.");
      return;
    }
    if (!dueDate) {
      setError("Data de vencimento é obrigatória.");
      return;
    }
    if (amount <= 0) {
      setError("Valor deve ser positivo.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        type,
        amount,
        categoryId: categoryId || undefined,
        accountId: accountId || undefined,
        dueDate,
        status,
        isRecurring,
        description: description.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar obrigação");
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
          <SheetTitle>{obligation ? "Editar obrigação" : "Nova obrigação"}</SheetTitle>
          <SheetDescription>
            {obligation
              ? "Atualize os dados desta obrigação."
              : "Crie uma conta a pagar ou receber."}
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col gap-4 px-6 pt-4"
        >
          {error ? (
            <div
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          {/* Name */}
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="obligation-name">
              Nome
            </label>
            <Input
              id="obligation-name"
              required
              value={title}
              maxLength={TEXT_LIMITS.TRANSACTION_TITLE_MAX_LENGTH}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex: Aluguel, Salário, Internet"
            />
          </div>

          {/* Type */}
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="obligation-type">
              Tipo
            </label>
            <Select
              value={type}
              onValueChange={(value) => handleTypeChange(value as ObligationType)}
            >
              <SelectTrigger id="obligation-type">
                <SelectValue placeholder="Selecionar tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="payable">A pagar</SelectItem>
                <SelectItem value="receivable">A receber</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Amount + Due Date */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="obligation-amount">
                Valor (R$)
              </label>
              <MoneyInput
                ariaLabel="Valor da obrigação em reais"
                className="w-full"
                id="obligation-amount"
                value={amount}
                onCommit={setAmount}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="obligation-due">
                {type === "receivable" ? "Data esperada" : "Vencimento"}
              </label>
              <Input
                id="obligation-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
              />
            </div>
          </div>

          {/* Category + Account */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="obligation-category">
                Categoria
              </label>
              <InlineCategorySelect
                categories={availableCategories}
                context={obligation?.context ?? globalContext}
                kind={typeKind}
                selectId="obligation-category"
                value={categoryId}
                placeholder="Selecionar categoria"
                onCategoryCreated={(category) =>
                  setAvailableCategories((current) => [...current, category])
                }
                onChange={(category) => setCategoryId(category?.id ?? "")}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="obligation-account">
                Conta
              </label>
              <select
                id="obligation-account"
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
          </div>

          {/* Recurrence Switch */}
          <label
            htmlFor="obligation-recurring"
            className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md border border-border bg-card p-4"
          >
            <span>
              <span className="block text-sm font-medium">Recorrente</span>
              <span className="block text-xs text-muted-foreground">
                Repete este valor como previsão nos próximos meses.
              </span>
            </span>
            <input
              id="obligation-recurring"
              type="checkbox"
              role="switch"
              checked={isRecurring}
              onChange={(event) => setIsRecurring(event.target.checked)}
              className="h-5 w-10 cursor-pointer accent-primary"
            />
          </label>

          {/* Status (only for create mode — edit mode uses separate settlement flow) */}
          {!obligation ? (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="obligation-status">
                Status inicial
              </label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as ObligationStatus)}
              >
                <SelectTrigger id="obligation-status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="paid">Pago</SelectItem>
                  <SelectItem value="canceled">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {/* Notes */}
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="obligation-notes">
              Observações
            </label>
            <textarea
              id="obligation-notes"
              value={description}
              maxLength={TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Detalhes adicionais sobre esta obrigação"
              rows={3}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="text-xs text-muted-foreground">
              {description.length}/{TEXT_LIMITS.MANUAL_DESCRIPTION_MAX_LENGTH} caracteres
            </p>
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
              {isSubmitting
                ? "Salvando..."
                : obligation
                  ? "Atualizar obrigação"
                  : "Criar obrigação"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
