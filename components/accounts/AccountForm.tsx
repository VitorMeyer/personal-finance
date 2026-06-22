"use client";

import { useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Account } from "@/types/finance";
import type { CreateAccountInput } from "@/lib/validations/account";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Button } from "@/components/ui/button";

type AccountFormProps = {
  account?: Account;
  onSubmit: (data: CreateAccountInput) => Promise<void>;
  onCancel: () => void;
};

export function AccountForm({ account, onSubmit, onCancel }: AccountFormProps) {
  const { context: globalContext } = useFinancialContext();
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<Account["type"]>(account?.type ?? "checking");
  const [context, setContext] = useState<Account["context"]>(account?.context ?? globalContext);
  const [balance, setBalance] = useState(account?.balance ?? 0);
  const [institution, setInstitution] = useState(account?.institution ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await onSubmit({
        name,
        type,
        context,
        balance,
        institution: institution || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar conta");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="transactionForm">
      {error && <div className="formError" role="alert">{error}</div>}

      <div className="formGroup">
        <label htmlFor="name">Nome</label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Nome da conta"
        />
      </div>

      <div className="formRow">
        <div className="formGroup">
          <label htmlFor="type">Tipo</label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value as Account["type"])}>
            <option value="checking">Conta corrente</option>
            <option value="savings">Poupança</option>
            <option value="credit_card">Cartão de crédito</option>
            <option value="cash">Dinheiro</option>
            <option value="investment">Investimento</option>
            <option value="loan">Empréstimo</option>
            <option value="other">Outro</option>
          </select>
        </div>

        <div className="formGroup">
          <label htmlFor="context">Contexto</label>
          <select id="context" value={context} onChange={(e) => setContext(e.target.value as Account["context"])}>
            <option value="personal">Pessoal</option>
            <option value="business">Empresa</option>
          </select>
        </div>
      </div>

      <div className="formRow">
        <div className="formGroup">
          <label htmlFor="balance">Saldo inicial (R$)</label>
          <MoneyInput
            ariaLabel="Saldo inicial em reais"
            className="w-full"
            id="balance"
            value={balance}
            onCommit={setBalance}
          />
        </div>

        <div className="formGroup">
          <label htmlFor="institution">Instituição</label>
          <input
            id="institution"
            type="text"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="Nome do banco"
          />
        </div>
      </div>

      <div className="formActions">
        <Button type="button" variant="outline" onClick={onCancel} className="min-h-11 rounded-full px-6 text-sm font-semibold">
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting} className="min-h-11 rounded-full px-6 text-sm font-semibold">
          {isSubmitting ? "Salvando..." : account ? "Atualizar" : "Criar conta"}
        </Button>
      </div>
    </form>
  );
}
