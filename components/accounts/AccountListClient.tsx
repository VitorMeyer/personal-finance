"use client";

import { useState } from "react";
import { CreditCard, Landmark, Pencil, Plus, Wallet } from "lucide-react";
import { useFinancialContext } from "@/components/financial-context-provider";
import type { Account, FinanceContext } from "@/types/finance";
import { formatCurrency } from "@/components/dashboard/formatters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AccountDrawer } from "./AccountDrawer";

type AccountListClientProps = {
  initialAccounts: Account[];
};

const accountTypeLabels: Record<Account["type"], string> = {
  checking: "Conta corrente",
  savings: "Poupança",
  credit_card: "Cartão de crédito",
  cash: "Dinheiro",
  investment: "Investimento",
  loan: "Empréstimo",
  other: "Outro",
};

const contextContent: Record<FinanceContext, { title: string; description: string }> = {
  business: {
    title: "Empresa",
    description: "Gerencie contas bancárias, caixas, investimentos e cartões da empresa.",
  },
  personal: {
    title: "Conta pessoal",
    description: "Gerencie suas contas, carteiras, investimentos e cartões pessoais.",
  },
};

const normalAccountTypes = new Set<Account["type"]>(["checking", "savings", "cash", "investment", "loan", "other"]);

const accountIcons = {
  checking: Landmark,
  savings: Landmark,
  credit_card: CreditCard,
  cash: Wallet,
  investment: Landmark,
  loan: Landmark,
  other: Landmark,
} satisfies Record<Account["type"], typeof Landmark>;

const sumBalances = (accounts: readonly Account[]) =>
  accounts.reduce((total, account) => total + account.balance, 0);

const contextTitle: Record<FinanceContext, string> = {
  business: "Empresa",
  personal: "Pessoal",
};

export function AccountListClient({ initialAccounts }: AccountListClientProps) {
  const { context } = useFinancialContext();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | undefined>(undefined);
  const [defaultType, setDefaultType] = useState<Account["type"] | undefined>(undefined);

  const openCreateDrawer = (type?: Account["type"]) => {
    setEditingAccount(undefined);
    setDefaultType(type);
    setDrawerOpen(true);
  };

  const openEditDrawer = (account: Account) => {
    setEditingAccount(account);
    setDefaultType(undefined);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Contas · {contextTitle[context]}</h1>
        <p className="text-sm text-muted-foreground">Organize contas bancárias, caixas, investimentos e cartões.</p>
      </div>

      <AccountsContextView
        accounts={initialAccounts}
        context={context}
        onNewAccount={openCreateDrawer}
        onEditAccount={openEditDrawer}
      />

      <AccountDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        accounts={initialAccounts}
        account={editingAccount}
        defaultType={defaultType}
      />
    </div>
  );
}

function AccountsContextView({
  accounts,
  context,
  onNewAccount,
  onEditAccount,
}: {
  accounts: Account[];
  context: FinanceContext;
  onNewAccount: (type?: Account["type"]) => void;
  onEditAccount: (account: Account) => void;
}) {
  const contextAccounts = accounts.filter((account) => account.context === context);
  const cards = contextAccounts.filter((account) => account.type === "credit_card");
  const normalAccounts = contextAccounts.filter((account) => normalAccountTypes.has(account.type));
  const content = contextContent[context];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{content.title}</CardTitle>
            <CardDescription>{content.description}</CardDescription>
          </div>
          <Button className="w-full sm:w-auto" onClick={() => onNewAccount()}>
            <Plus className="size-4" aria-hidden="true" />
            Nova conta
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="Total em contas" value={formatCurrency(sumBalances(normalAccounts))} />
          <SummaryCard label="Resumo dos cartões" value={formatCurrency(sumBalances(cards))} tone="negative" />
          <SummaryCard label="Contas ativas" value={`${contextAccounts.filter((account) => account.isActive !== false).length}`} />
        </CardContent>
      </Card>

      <AccountSection
        title="Contas e patrimônio"
        description="Contas correntes, poupança, dinheiro, investimentos e empréstimos."
        accounts={normalAccounts}
        emptyText="Nenhuma conta cadastrada para este contexto."
        onEditAccount={onEditAccount}
      />

      <AccountSection
        title="Resumo dos cartões"
        description="Cartões de crédito vinculados a este contexto."
        accounts={cards}
        emptyText="Nenhum cartão cadastrado para este contexto."
        onEditAccount={onEditAccount}
        onNewCard={() => onNewAccount("credit_card")}
      />
    </div>
  );
}

function SummaryCard({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "negative" }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-2 text-xl font-semibold tabular-nums ${tone === "negative" ? "text-destructive" : "text-foreground"}`}>{value}</p>
    </div>
  );
}

function AccountSection({
  title,
  description,
  accounts,
  emptyText,
  onEditAccount,
  onNewCard,
}: {
  title: string;
  description: string;
  accounts: Account[];
  emptyText: string;
  onEditAccount: (account: Account) => void;
  onNewCard?: () => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {onNewCard && (
          <Button className="w-full sm:w-auto" size="sm" onClick={onNewCard}>
            <Plus className="size-4" aria-hidden="true" />
            Novo cartão
          </Button>
        )}
      </div>
      {accounts.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account) => (
            <AccountCard key={account.id} account={account} onEdit={() => onEditAccount(account)} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{emptyText}</div>
      )}
    </section>
  );
}

function AccountCard({ account, onEdit }: { account: Account; onEdit: () => void }) {
  const Icon = accountIcons[account.type];
  const isCreditCard = account.type === "credit_card";

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate text-base">{account.name}</CardTitle>
              <CardDescription className="truncate">{accountTypeLabels[account.type]}</CardDescription>
            </div>
          </div>
          <Badge className="shrink-0" variant={account.isActive === false ? "secondary" : "default"}>
            {account.isActive === false ? "Inativa" : "Ativa"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-1 text-sm">
          <span className="text-muted-foreground">Banco / instituição</span>
          <strong className="break-words">{account.institution || "—"}</strong>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{isCreditCard ? "Fatura atual" : "Saldo atual"}</p>
          <p className={`mt-1 text-2xl font-semibold tabular-nums ${account.balance < 0 || isCreditCard ? "text-destructive" : "text-primary"}`}>
            {formatCurrency(account.balance)}
          </p>
          <p className="text-xs text-muted-foreground">Moeda: {account.currency}</p>
        </div>
        <Button variant="outline" className="w-full" onClick={onEdit}>
          <Pencil className="size-4" aria-hidden="true" />
          Editar
        </Button>
      </CardContent>
    </Card>
  );
}
