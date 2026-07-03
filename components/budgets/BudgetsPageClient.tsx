"use client";

import { Copy, Plus } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/components/dashboard/formatters";
import { MoneyInput } from "@/components/shared/MoneyInput";
import type { BudgetPlanResult, BudgetMonthObligation } from "@/lib/budgets/types";
type BudgetImpactSummary = {
  expense: number;
  income: number;
  net: number;
  itemCount: number;
  label: string;
};

type BudgetPlanWithImpact = BudgetPlanResult & {
  budgetImpactSummary?: BudgetImpactSummary;
};
import type { Account, Category, FinanceContext, Recurrence } from "@/types/finance";
import type { CreateCategoryInput } from "@/lib/validations/category";
import { BudgetSummaryCards } from "@/components/budgets/BudgetSummaryCards";
import { SavingsGoalsSection } from "@/components/budgets/SavingsGoalsSection";
import type { SavingsGoalFormData } from "@/components/budgets/SavingsGoalForm";
import { SpendingBudgetTable } from "@/components/budgets/SpendingBudgetTable";
import { MonthlyIncomeObligationsCard } from "@/components/budgets/MonthlyIncomeObligationsCard";
import { MonthlyObligationsTable } from "@/components/budgets/MonthlyObligationsTable";
import { CategoryForm } from "@/components/categories/CategoryForm";
import { ObligationForm, type ObligationFormData } from "@/components/obligations/ObligationForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type BudgetsPageClientProps = {
  accounts: Account[];
  categories: Category[];
  initialYear: number;
  initialMonth: number;
  initialPlans: Record<FinanceContext, BudgetPlanResult>;
};

const monthLabels = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const contextContent: Record<FinanceContext, { title: string; description: string }> = {
  business: {
    title: "Empresa",
    description: "Planeje gastos operacionais e reservas da empresa por mês.",
  },
  personal: {
    title: "Conta pessoal",
    description: "Organize seu orçamento pessoal, categorias de gasto e caixinhas.",
  },
};

export function BudgetsPageClient({ accounts, categories, initialYear, initialMonth, initialPlans }: BudgetsPageClientProps) {
  const { context: activeContext } = useFinancialContext();
  const [year, setYear] = useState(String(initialYear));
  const [month, setMonth] = useState(String(initialMonth).padStart(2, "0"));
  const [plans, setPlans] = useState(initialPlans);
  const [budgetImpacts, setBudgetImpacts] = useState<Record<FinanceContext, BudgetImpactSummary | null>>({ personal: null, business: null });
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const years = useMemo(() => [initialYear - 1, initialYear, initialYear + 1], [initialYear]);
  const selectedYear = Number(year);
  const selectedMonth = Number(month);

  const refreshPlan = useCallback(async (context: FinanceContext, targetYear = selectedYear, targetMonth = selectedMonth) => {
    setIsLoading(true);
    const response = await fetch(`/api/budgets?context=${context}&year=${targetYear}&month=${targetMonth}`);
    const plan = (await response.json()) as BudgetPlanWithImpact;
    setPlans((current) => ({ ...current, [context]: plan }));
    setBudgetImpacts((current) => ({ ...current, [context]: plan.budgetImpactSummary ?? null }));
    setIsLoading(false);
  }, [selectedMonth, selectedYear]);

  const handleYearChange = (value: string) => {
    const nextYear = Number(value);
    setYear(value);
    void refreshPlan(activeContext, nextYear, selectedMonth);
  };

  const handleMonthChange = (value: string) => {
    const nextMonth = Number(value);
    setMonth(value);
    void refreshPlan(activeContext, selectedYear, nextMonth);
  };

  const handleCopyPreviousMonth = async (context: FinanceContext) => {
    setIsLoading(true);
    setFeedback(null);
    const response = await apiFetch("/api/budgets/copy-previous", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context, year: selectedYear, month: selectedMonth }),
    });
    const result = (await response.json()) as { copied?: number; skipped?: number; error?: string };
    await refreshPlan(context);
    setFeedback(response.ok ? `${result.copied ?? 0} registros copiados, ${result.skipped ?? 0} ignorados.` : result.error ?? "Não foi possível copiar o mês anterior.");
  };

  const handleCategoryBudgetChange = async (context: FinanceContext, categoryId: string, plannedAmount: number) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch("/api/budgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context, year: selectedYear, month: selectedMonth, categoryId, plannedAmount }),
    });
    await refreshPlan(context);
  };

  const handleIncomeRecurrenceChange = async (
    context: FinanceContext,
    categoryId: string,
    plannedAmount: number,
    recurrence: Recurrence | null,
  ) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch("/api/budgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context, year: selectedYear, month: selectedMonth, categoryId, plannedAmount, recurrence }),
    });
    await refreshPlan(context);
  };

  const handleCreateGoal = async (context: FinanceContext, data: SavingsGoalFormData) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch("/api/savings-goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context, ...data }),
    });
    await refreshPlan(context);
  };

  const handleUpdateGoal = async (context: FinanceContext, goalId: string, data: SavingsGoalFormData) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch(`/api/savings-goals/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    await refreshPlan(context);
  };

  const handleDeleteGoal = async (context: FinanceContext, goalId: string) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch(`/api/savings-goals/${goalId}`, { method: "DELETE" });
    await refreshPlan(context);
  };

  const handleContributionChange = async (context: FinanceContext, goalId: string, plannedAmount: number) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch("/api/savings-goals/contributions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context, year: selectedYear, month: selectedMonth, goalId, plannedAmount }),
    });
    await refreshPlan(context);
  };

  const handleCreateCategory = async (context: FinanceContext, data: CreateCategoryInput): Promise<Category> => {
    setIsLoading(true);
    setFeedback(null);
    const response = await apiFetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, context }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error ?? "Erro ao criar categoria");
    }
    const category = (await response.json()) as Category;
    await refreshPlan(context);
    return category;
  };

  const handleUpdateCategory = async (context: FinanceContext, categoryId: string, data: CreateCategoryInput) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch(`/api/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, context }),
    });
    await refreshPlan(context);
  };

  const handleDeleteCategory = async (context: FinanceContext, categoryId: string) => {
    setIsLoading(true);
    setFeedback(null);
    await apiFetch(`/api/categories/${categoryId}`, { method: "DELETE" });
    await refreshPlan(context);
  };

  const handleReceiveObligation = async (context: FinanceContext, obligationId: string) => {
    setIsLoading(true);
    setFeedback(null);
    const today = new Date().toISOString().slice(0, 10);
    await apiFetch(`/api/obligations/${obligationId}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paidAt: today }),
    });
    await refreshPlan(context);
  };

  const handleCreateIncomeObligation = async (
    context: FinanceContext,
    data: { title: string; amount: number; dueDate: string; categoryId?: string; description?: string },
  ) => {
    setIsLoading(true);
    setFeedback(null);
    const response = await apiFetch("/api/obligations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        context,
        type: "receivable",
        status: "pending",
        amount: data.amount,
        dueDate: data.dueDate,
        title: data.title,
        categoryId: data.categoryId || undefined,
        description: data.description || undefined,
        source: "manual",
      }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Erro ao criar renda" }));
      throw new Error(error.error ?? "Erro ao criar renda");
    }
    await refreshPlan(context);
  };

  const handleCreateObligation = async (context: FinanceContext, data: ObligationFormData) => {
    setIsLoading(true);
    setFeedback(null);
    const response = await apiFetch("/api/obligations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        context,
        title: data.title,
        type: data.type,
        status: data.status,
        amount: data.amount,
        categoryId: data.categoryId,
        accountId: data.accountId,
        dueDate: data.dueDate,
        description: data.description,
        recurrence: data.isRecurring
          ? { frequency: "monthly", interval: 1, startsAt: data.dueDate }
          : undefined,
        source: "manual",
      }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Erro ao criar obrigação" }));
      throw new Error(error.error ?? "Erro ao criar obrigação");
    }
    await refreshPlan(context);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Orçamento e metas · {activeContext === "business" ? "Empresa" : "Pessoal"}</h1>
          <p className="text-sm text-muted-foreground">
            Planeje renda, limites por categoria e caixinhas para cada contexto.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={year} onValueChange={handleYearChange}>
            <SelectTrigger className="w-full sm:w-28" aria-label="Ano">
              <SelectValue placeholder="Ano" />
            </SelectTrigger>
            <SelectContent>
              {years.map((availableYear) => (
                <SelectItem key={availableYear} value={String(availableYear)}>
                  {availableYear}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={month} onValueChange={handleMonthChange}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Mês">
              <SelectValue placeholder="Mês" />
            </SelectTrigger>
            <SelectContent>
              {monthLabels.map((label, index) => (
                <SelectItem key={label} value={String(index + 1).padStart(2, "0")}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <BudgetContextView
        accounts={accounts}
        budgetImpact={budgetImpacts[activeContext]}
        categories={categories}
        context={activeContext}
        feedback={feedback}
        isLoading={isLoading}
        month={selectedMonth}
        plan={plans[activeContext]}
        year={selectedYear}
        onCategoryBudgetChange={handleCategoryBudgetChange}
        onIncomeRecurrenceChange={handleIncomeRecurrenceChange}
        onChangeContribution={handleContributionChange}
        onCreateGoal={handleCreateGoal}
        onCopyPreviousMonth={handleCopyPreviousMonth}
        onCreateCategory={handleCreateCategory}
        onDeleteGoal={handleDeleteGoal}
        onDeleteCategory={handleDeleteCategory}
        onUpdateGoal={handleUpdateGoal}
        onUpdateCategory={handleUpdateCategory}
        onReceiveObligation={handleReceiveObligation}
        onCreateIncomeObligation={handleCreateIncomeObligation}
        onCreateObligation={handleCreateObligation}
      />
    </div>
  );
}

function BudgetContextView({
  accounts,
  budgetImpact,
  categories,
  context,
  feedback,
  isLoading,
  month,
  plan,
  year,
  onCategoryBudgetChange,
  onIncomeRecurrenceChange,
  onChangeContribution,
  onCreateGoal,
  onCopyPreviousMonth,
  onCreateCategory,
  onDeleteGoal,
  onDeleteCategory,
  onUpdateGoal,
  onUpdateCategory,
  onReceiveObligation,
  onCreateIncomeObligation,
  onCreateObligation,
}: {
  accounts: Account[];
  budgetImpact: BudgetImpactSummary | null;
  categories: Category[];
  context: FinanceContext;
  feedback: string | null;
  isLoading: boolean;
  month: number;
  plan: BudgetPlanResult;
  year: number;
  onCategoryBudgetChange: (context: FinanceContext, categoryId: string, plannedAmount: number) => Promise<void>;
  onIncomeRecurrenceChange: (context: FinanceContext, categoryId: string, plannedAmount: number, recurrence: Recurrence | null) => Promise<void>;
  onChangeContribution: (context: FinanceContext, goalId: string, plannedAmount: number) => Promise<void>;
  onCreateGoal: (context: FinanceContext, data: SavingsGoalFormData) => Promise<void>;
  onCopyPreviousMonth: (context: FinanceContext) => Promise<void>;
  onCreateCategory: (context: FinanceContext, data: CreateCategoryInput) => Promise<Category>;
  onDeleteGoal: (context: FinanceContext, goalId: string) => Promise<void>;
  onDeleteCategory: (context: FinanceContext, categoryId: string) => Promise<void>;
  onUpdateGoal: (context: FinanceContext, goalId: string, data: SavingsGoalFormData) => Promise<void>;
  onUpdateCategory: (context: FinanceContext, categoryId: string, data: CreateCategoryInput) => Promise<void>;
  onReceiveObligation: (context: FinanceContext, obligationId: string) => Promise<void>;
  onCreateIncomeObligation: (context: FinanceContext, data: { title: string; amount: number; dueDate: string; categoryId?: string; description?: string }) => Promise<void>;
  onCreateObligation: (context: FinanceContext, data: ObligationFormData) => Promise<void>;
}) {
  const content = contextContent[context];
  const [categoryForm, setCategoryForm] = useState<{ kind: "income" | "expense"; category?: Category } | null>(null);
  const [plannedAmount, setPlannedAmount] = useState(0);
  const [isRecurringIncomeBudget, setIsRecurringIncomeBudget] = useState(false);
  const [showIncomeObligationForm, setShowIncomeObligationForm] = useState(false);
  const [showObligationForm, setShowObligationForm] = useState(false);

  // Income obligation form state
  const [incomeTitle, setIncomeTitle] = useState("");
  const [incomeAmount, setIncomeAmount] = useState(0);
  const [incomeDueDate, setIncomeDueDate] = useState(
    () => `${year}-${String(month).padStart(2, "0")}-01`,
  );
  const [incomeCategoryId, setIncomeCategoryId] = useState("");
  const [incomeNote, setIncomeNote] = useState("");
  const [incomeFormError, setIncomeFormError] = useState<string | null>(null);
  const [isSubmittingIncome, setIsSubmittingIncome] = useState(false);

  const closeCategoryForm = () => {
    setCategoryForm(null);
    setPlannedAmount(0);
    setIsRecurringIncomeBudget(false);
  };

  const closeIncomeObligationForm = () => {
    setShowIncomeObligationForm(false);
    setIncomeTitle("");
    setIncomeAmount(0);
    setIncomeDueDate(`${year}-${String(month).padStart(2, "0")}-01`);
    setIncomeCategoryId("");
    setIncomeNote("");
    setIncomeFormError(null);
  };

  const handleReceiveObligation = useCallback(async (obligation: BudgetMonthObligation) => {
    if (obligation.isVirtualProjection) return;

    await onReceiveObligation(context, obligation.id);
  }, [context, onReceiveObligation]);

  const handleCreateIncomeObligationLocal = async () => {
    setIncomeFormError(null);

    if (!incomeTitle.trim()) {
      setIncomeFormError("Título é obrigatório.");
      return;
    }
    if (incomeAmount <= 0) {
      setIncomeFormError("Valor deve ser positivo.");
      return;
    }
    if (!incomeDueDate) {
      setIncomeFormError("Data de vencimento é obrigatória.");
      return;
    }

    setIsSubmittingIncome(true);
    try {
      await onCreateIncomeObligation(context, {
        title: incomeTitle.trim(),
        amount: incomeAmount,
        dueDate: incomeDueDate,
        categoryId: incomeCategoryId || undefined,
        description: incomeNote.trim() || undefined,
      });
      closeIncomeObligationForm();
    } catch (err) {
      setIncomeFormError(err instanceof Error ? err.message : "Erro ao criar renda");
    } finally {
      setIsSubmittingIncome(false);
    }
  };

  const handleCreateObligationLocal = async (data: ObligationFormData) => {
    await onCreateObligation(context, data);
    setShowObligationForm(false);
  };

  const getMonthlyRecurrence = (): Recurrence => ({
    frequency: "monthly",
    interval: 1,
    startsAt: `${year}-${String(month).padStart(2, "0")}-01`,
  });

  const submitCategoryForm = async (data: CreateCategoryInput) => {
    if (!categoryForm) return;
    const payload = { ...data, kind: categoryForm.kind, context };
    let categoryId: string;

    if (categoryForm.category) {
      await onUpdateCategory(context, categoryForm.category.id, payload);
      categoryId = categoryForm.category.id;
    } else {
      const category = await onCreateCategory(context, payload);
      categoryId = category.id;
    }

    if (plannedAmount > 0 && categoryId) {
      if (categoryForm.kind === "income" && isRecurringIncomeBudget) {
        await onIncomeRecurrenceChange(context, categoryId, plannedAmount, getMonthlyRecurrence());
      } else {
        await onCategoryBudgetChange(context, categoryId, plannedAmount);
      }
    }
    closeCategoryForm();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{content.title}</CardTitle>
            <CardDescription>{content.description}</CardDescription>
          </div>
          <Button disabled={isLoading} variant="outline" onClick={() => onCopyPreviousMonth(context)}>
            <Copy className="size-4" aria-hidden="true" />
            {isLoading ? "Atualizando..." : "Copiar mês anterior"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <BudgetSummaryCards plan={plan} />
          {feedback ? <p className="text-sm text-muted-foreground" role="status">{feedback}</p> : null}
          {budgetImpact ? (
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Impacto financeiro real do mês</p>
                <Badge variant="secondary">{budgetImpact.label}</Badge>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Saídas</p>
                  <p className="text-lg font-semibold tabular-nums text-destructive">
                    - {formatCurrency(budgetImpact.expense)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Entradas</p>
                  <p className="text-lg font-semibold tabular-nums text-primary">
                    + {formatCurrency(budgetImpact.income)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Resultado</p>
                  <p className={`text-lg font-semibold tabular-nums ${budgetImpact.net < 0 ? "text-destructive" : "text-primary"}`}>
                    {budgetImpact.net < 0 ? "- " : "+ "}{formatCurrency(Math.abs(budgetImpact.net))}
                  </p>
                </div>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {budgetImpact.itemCount} itens considerados no mês de pagamento (cartão, boletos, PIX). Consulte o dashboard para visão de consumo.
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Metas + Renda side-by-side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <SavingsGoalsSection
            disabled={isLoading}
            embedded
            embeddedHeader={{
              title: "Metas e caixinhas",
              description: "Planeje reservas futuras sem misturar com gastos de cartão, PIX ou dinheiro.",
            }}
            plan={plan}
            onChangeContribution={(goalId, plannedAmount) => onChangeContribution(context, goalId, plannedAmount)}
            onCreateGoal={(data) => onCreateGoal(context, data)}
            onDeleteGoal={(goalId) => onDeleteGoal(context, goalId)}
            onUpdateGoal={(goalId, data) => onUpdateGoal(context, goalId, data)}
          />
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Renda do mês</CardTitle>
              <CardDescription>
                Planeje tudo que deve entrar no mês. Cada renda vira uma conta a receber com data.
              </CardDescription>
            </div>
            <Button disabled={isLoading} size="sm" onClick={() => setShowIncomeObligationForm(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Nova fonte de renda
            </Button>
          </CardHeader>
          <CardContent>
            <MonthlyIncomeObligationsCard
              disabled={isLoading}
              isLoading={isLoading}
              obligations={plan.receivableObligations ?? []}
              onReceive={handleReceiveObligation}
            />
          </CardContent>
        </Card>
      </div>

      {/* Obrigações do mês */}
      <SectionCard
        action={(
          <Button disabled={isLoading} size="sm" onClick={() => setShowObligationForm(true)}>
            <Plus className="size-4" aria-hidden="true" />
            Nova obrigação
          </Button>
        )}
        description="Compromissos do mês com data de vencimento. Acompanhe o que precisa pagar ou receber."
        title="Obrigações do mês"
      >
        <MonthlyObligationsTable
          disabled={isLoading}
          isLoading={isLoading}
          obligations={plan.obligations ?? []}
          receivableObligations={plan.receivableObligations ?? []}
          onReceive={handleReceiveObligation}
        />
      </SectionCard>

      {/* Categorias de gastos */}
      <SectionCard
        description="Edite o valor planejado por categoria e compare com o gasto real do mês. Gastos acima do orçado precisam ser ajustados."
        title="Gastos mensais"
        action={<Button disabled={isLoading} onClick={() => setCategoryForm({ kind: "expense" })}>Nova categoria</Button>}
      >
        <SpendingBudgetTable
          disabled={isLoading}
          plan={plan}
          onDeleteCategory={(category) => onDeleteCategory(context, category.id)}
          onEditCategory={(category) => setCategoryForm({ kind: "expense", category })}
          onChangePlannedAmount={(categoryId, plannedAmount) => onCategoryBudgetChange(context, categoryId, plannedAmount)}
        />
      </SectionCard>

      <ObligationForm
        accounts={accounts}
        categories={categories}
        open={showObligationForm}
        onOpenChange={setShowObligationForm}
        onSave={handleCreateObligationLocal}
      />

      {/* Income obligation form sheet */}
      <Sheet open={showIncomeObligationForm} onOpenChange={(open) => { if (!open) closeIncomeObligationForm(); }}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Nova fonte de renda</SheetTitle>
            <SheetDescription>
              Crie uma conta a receber com data prevista de entrada.
            </SheetDescription>
          </SheetHeader>
          <div className="px-4 space-y-4">
            {incomeFormError ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                {incomeFormError}
              </div>
            ) : null}

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="income-title">Título</label>
              <Input
                id="income-title"
                placeholder="Ex: Salário, Freelance..."
                value={incomeTitle}
                onChange={(e) => setIncomeTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="income-amount">Valor (R$)</label>
              <MoneyInput
                ariaLabel="Valor da renda em reais"
                className="w-full"
                id="income-amount"
                value={incomeAmount}
                onCommit={setIncomeAmount}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="income-date">Data esperada</label>
              <Input
                id="income-date"
                type="date"
                value={incomeDueDate}
                onChange={(e) => setIncomeDueDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="income-category">Categoria (opcional)</label>
              <Input
                id="income-category"
                placeholder="ID da categoria"
                value={incomeCategoryId}
                onChange={(e) => setIncomeCategoryId(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="income-note">
                Observação
                <span className="text-xs text-muted-foreground ml-1">(opcional)</span>
              </label>
              <textarea
                id="income-note"
                placeholder="Ex: Pagamento do projeto X..."
                rows={2}
                value={incomeNote}
                onChange={(e) => setIncomeNote(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeIncomeObligationForm}>
                Cancelar
              </Button>
              <Button type="button" disabled={isSubmittingIncome || isLoading} onClick={handleCreateIncomeObligationLocal}>
                {isSubmittingIncome ? "Criando..." : "Criar renda"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Category form sheet (expense only) */}
      <Sheet open={Boolean(categoryForm)} onOpenChange={(open) => { if (!open) closeCategoryForm(); }}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{categoryForm?.category ? "Editar" : "Nova"} {categoryForm?.kind === "income" ? "fonte de renda" : "categoria de gasto"}</SheetTitle>
            <SheetDescription>Gerencie categorias diretamente pelo planejamento mensal.</SheetDescription>
          </SheetHeader>
          <div className="px-4 space-y-6">
            {categoryForm ? (
              <>
                <CategoryForm
                  category={categoryForm.category}
                  defaultContext={context}
                  defaultKind={categoryForm.kind}
                  hideActions
                  onCancel={closeCategoryForm}
                  onSubmit={submitCategoryForm}
                />
                {!categoryForm.category && (
                  <div className="space-y-2">
                    <label htmlFor="budget-planned-amount" className="text-sm font-medium">
                      Valor planejado (R$)
                    </label>
                    <MoneyInput
                      ariaLabel="Valor planejado para o orçamento"
                      className="w-full"
                      id="budget-planned-amount"
                      value={plannedAmount}
                      onCommit={setPlannedAmount}
                    />
                    <p className="text-xs text-muted-foreground">
                      Já defina quanto planeja receber ou gastar neste mês.
                    </p>
                    {categoryForm.kind === "income" ? (
                      <label htmlFor="budget-recurring-income" className="flex min-h-11 items-center justify-between gap-4 rounded-md border border-border bg-card p-4">
                        <span>
                          <span className="block text-sm font-medium">Renda recorrente</span>
                          <span className="block text-sm text-muted-foreground">
                            Repete este valor como previsão mensal. Não cria lançamento real.
                          </span>
                        </span>
                        <input
                          id="budget-recurring-income"
                          type="checkbox"
                          role="switch"
                          checked={isRecurringIncomeBudget}
                          onChange={(event) => setIsRecurringIncomeBudget(event.target.checked)}
                          className="h-5 w-10 cursor-pointer accent-primary"
                        />
                      </label>
                    ) : null}
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={closeCategoryForm}>
                    Cancelar
                  </Button>
                  <Button type="submit" form="budget-category-form" disabled={isLoading}>
                    {isLoading ? "Salvando..." : categoryForm.category ? "Atualizar" : "Criar categoria"}
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function SectionCard({ title, description, action, children }: { title: string; description: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
