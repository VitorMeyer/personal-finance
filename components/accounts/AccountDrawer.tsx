"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Account } from "@/types/finance";
import type { CreateAccountInput } from "@/lib/validations/account";
import { apiFetch } from "@/lib/api-client";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

type AccountDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  account?: Account;
  defaultType?: Account["type"];
};

const accountTypeOptions: { value: Account["type"]; label: string }[] = [
  { value: "checking", label: "Conta corrente" },
  { value: "savings", label: "Poupança" },
  { value: "cash", label: "Dinheiro" },
  { value: "investment", label: "Investimento" },
  { value: "loan", label: "Empréstimo" },
  { value: "other", label: "Outro" },
];

export function AccountDrawer({
  open,
  onOpenChange,
  accounts,
  account,
  defaultType,
}: AccountDrawerProps) {
  const router = useRouter();
  const { context: globalContext } = useFinancialContext();
  const isEditing = Boolean(account);
  const initialTab = (defaultType ?? account?.type) === "credit_card" ? "card" : "account";

  // Tab state
  const [tab, setTab] = useState<"account" | "card">(initialTab);

  // Form state
  const [name, setName] = useState("");
  const [type, setType] = useState<Account["type"]>("checking");
  const [context, setContext] = useState<Account["context"]>(globalContext);
  const [balance, setBalance] = useState(0);
  const [institution, setInstitution] = useState("");
  const [creditCardOpeningDay, setCreditCardOpeningDay] = useState(0);
  const [creditCardDueDay, setCreditCardDueDay] = useState(0);
  const [creditCardPaymentDay, setCreditCardPaymentDay] = useState(0);
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [creditLimit, setCreditLimit] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Initialize form when editing
  const resetForm = useCallback(() => {
    setName(account?.name ?? "");
    setType(account?.type ?? "checking");
    setContext(account?.context ?? globalContext);
    setBalance(account?.balance ?? 0);
    setInstitution(account?.institution ?? "");
    setCreditCardOpeningDay(account?.creditCardOpeningDay ?? 0);
    setCreditCardDueDay(account?.creditCardDueDay ?? 0);
    setCreditCardPaymentDay(account?.creditCardPaymentDay ?? 0);
    setPaymentAccountId(account?.paymentAccountId ?? "");
    setCreditLimit(account?.creditLimit ?? 0);
    setError("");
  }, [account, globalContext]);

  useEffect(() => {
    if (open) {
      // Reset is tied to drawer visibility so stale edit values do not leak between opens.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      resetForm();
      setTab(initialTab);
    }
  }, [open, resetForm, initialTab]);

  const isCreditCard = isEditing ? account?.type === "credit_card" : tab === "card";
  const eligiblePaymentAccounts = accounts.filter(
    (candidate) =>
      candidate.context === context &&
      candidate.id !== account?.id &&
      ["checking", "savings"].includes(candidate.type),
  );
  const selectedPaymentAccountId = eligiblePaymentAccounts.some((candidate) => candidate.id === paymentAccountId)
    ? paymentAccountId
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const effectiveType = isEditing ? account!.type : (tab === "card" ? "credit_card" : type);
      const payload: CreateAccountInput = {
        name: name.trim(),
        type: effectiveType,
        context,
        balance: balance || undefined,
        institution: institution.trim() || undefined,
      };

      if (effectiveType === "credit_card" || tab === "card") {
        payload.creditCardOpeningDay = creditCardOpeningDay || undefined;
        payload.creditCardDueDay = creditCardDueDay || undefined;
        payload.creditCardPaymentDay = creditCardPaymentDay || undefined;
        payload.paymentAccountId = selectedPaymentAccountId || null;
        payload.creditLimit = creditLimit || undefined;
      }

      if (isEditing) {
        const response = await apiFetch(`/api/accounts/${account!.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error ?? "Erro ao atualizar conta");
        }
      } else {
        const response = await apiFetch("/api/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error ?? "Erro ao criar conta");
        }
      }

      onOpenChange(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar conta");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer direction="right" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="overflow-y-auto sm:max-w-xl">
        <DrawerHeader>
          <DrawerTitle>
            {isEditing ? "Editar" : "Nova"} {isCreditCard ? "cartão" : "conta"}
          </DrawerTitle>
          <DrawerDescription>
            {isEditing
              ? "Atualize os dados da conta ou cartão."
              : "Cadastre uma nova conta bancária ou cartão de crédito."}
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="space-y-5 px-4">
          {error && (
            <div
              className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* Type tabs — only for creation */}
          {!isEditing && (
            <Tabs value={tab} onValueChange={(v) => setTab(v as "account" | "card")}>
              <TabsList>
                <TabsTrigger value="account">Conta bancária</TabsTrigger>
                <TabsTrigger value="card">Cartão de crédito</TabsTrigger>
              </TabsList>
              <TabsContent value="account" className="sr-only" />
              <TabsContent value="card" className="sr-only" />
            </Tabs>
          )}

          {/* Name */}
          <fieldset className="space-y-1.5">
            <label htmlFor="account-name" className="text-sm font-medium">
              Nome
            </label>
            <Input
              id="account-name"
              required
              placeholder="Nome da conta"
              value={name}
              maxLength={TEXT_LIMITS.ACCOUNT_NAME_MAX_LENGTH}
              onChange={(e) => setName(e.target.value)}
            />
          </fieldset>

          {/* Account type — only for non-credit-card accounts, and only when creating */}
          {!isCreditCard && !isEditing && (
            <fieldset className="space-y-1.5">
              <label htmlFor="account-type" className="text-sm font-medium">
                Tipo
              </label>
              <Select value={type} onValueChange={(v) => setType(v as Account["type"])}>
                <SelectTrigger id="account-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {accountTypeOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </fieldset>
          )}

          {/* Context */}
          <fieldset className="space-y-1.5">
            <label htmlFor="account-context" className="text-sm font-medium">
              Contexto
            </label>
            <Select value={context} onValueChange={(v) => setContext(v as Account["context"])}>
              <SelectTrigger id="account-context" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="personal">Pessoal</SelectItem>
                <SelectItem value="business">Empresa</SelectItem>
              </SelectContent>
            </Select>
          </fieldset>

          {/* Institution */}
          <fieldset className="space-y-1.5">
            <label htmlFor="account-institution" className="text-sm font-medium">
              Instituição
            </label>
            <Input
              id="account-institution"
              placeholder="Nome do banco"
              value={institution}
              maxLength={TEXT_LIMITS.INSTITUTION_NAME_MAX_LENGTH}
              onChange={(e) => setInstitution(e.target.value)}
            />
          </fieldset>

          {/* Balance — only for non-credit-card */}
          {(!isCreditCard || (isEditing && account?.type !== "credit_card")) && (
            <fieldset className="space-y-1.5">
              <label htmlFor="account-balance" className="text-sm font-medium">
                Saldo inicial (R$)
              </label>
              <MoneyInput
                ariaLabel="Saldo inicial em reais"
                className="w-full"
                id="account-balance"
                value={balance}
                onCommit={setBalance}
              />
            </fieldset>
          )}

          {/* Credit card specific fields */}
          {isCreditCard && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="space-y-1.5">
                  <label htmlFor="opening-day" className="text-sm font-medium">
                    Abertura da fatura
                  </label>
                  <Input
                    id="opening-day"
                    type="number"
                    min={1}
                    max={31}
                    placeholder="21"
                    value={creditCardOpeningDay || ""}
                    onChange={(e) => setCreditCardOpeningDay(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Dia em que a fatura fecha.
                  </p>
                </fieldset>

                <fieldset className="space-y-1.5">
                  <label htmlFor="due-day" className="text-sm font-medium">
                    Vencimento
                  </label>
                  <Input
                    id="due-day"
                    type="number"
                    min={1}
                    max={31}
                    placeholder="28"
                    value={creditCardDueDay || ""}
                    onChange={(e) => setCreditCardDueDay(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Data limite para pagamento.
                  </p>
                </fieldset>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="space-y-1.5">
                  <label htmlFor="payment-day" className="text-sm font-medium">
                    Pagamento
                  </label>
                  <Input
                    id="payment-day"
                    type="number"
                    min={1}
                    max={31}
                    placeholder="5"
                    value={creditCardPaymentDay || ""}
                    onChange={(e) => setCreditCardPaymentDay(Number(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Dia em que você paga a fatura.
                  </p>
                </fieldset>

                <fieldset className="space-y-1.5">
                  <label htmlFor="credit-limit" className="text-sm font-medium">
                    Limite de crédito (R$)
                  </label>
                  <MoneyInput
                    ariaLabel="Limite de crédito em reais"
                    className="w-full"
                    id="credit-limit"
                    value={creditLimit}
                    onCommit={setCreditLimit}
                  />
                  <p className="text-xs text-muted-foreground">
                    Limite total do cartão.
                  </p>
                </fieldset>
              </div>

              <fieldset className="space-y-1.5">
                <label htmlFor="payment-account" className="text-sm font-medium">
                  Conta para pagamento da fatura
                </label>
                <Select value={selectedPaymentAccountId} onValueChange={setPaymentAccountId}>
                  <SelectTrigger id="payment-account" className="w-full">
                    <SelectValue placeholder="Selecione conta corrente ou poupança" />
                  </SelectTrigger>
                  <SelectContent>
                    {eligiblePaymentAccounts.map((paymentAccount) => (
                      <SelectItem key={paymentAccount.id} value={paymentAccount.id}>
                        {paymentAccount.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Usada para conciliar pagamentos de fatura sem criar receita falsa.
                </p>
                {eligiblePaymentAccounts.length === 0 && (
                  <p className="text-xs text-destructive">
                    Cadastre uma conta corrente ou poupança neste contexto antes de salvar o cartão.
                  </p>
                )}
              </fieldset>
            </>
          )}
        </form>

        <DrawerFooter className="border-t pt-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || !name.trim() || (Boolean(isCreditCard) && !selectedPaymentAccountId)}
            onClick={handleSubmit}
          >
            {isSubmitting
              ? "Salvando..."
              : isEditing
                ? "Atualizar"
                : "Criar"}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
