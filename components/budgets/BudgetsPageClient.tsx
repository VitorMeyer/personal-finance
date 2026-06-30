"use client";

import { Copy } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useFinancialContext } from "@/components/financial-context-provider";
import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/components/dashboard/formatters";
import { MoneyInput } from "@/components/shared/MoneyInput";
import type { BudgetPlanResult } from "@/lib/budgets/types";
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
import type { Category, FinanceContext, Recurrence } from "@/types/finance";
import type { CreateCategoryInput } from "@/lib/validations/category";
import { BudgetSummaryCards } from "@/components/budgets/BudgetSummaryCards";
import { IncomeBudgetTable } from "@/components/budgets/IncomeBudgetTable";
import { SavingsGoalsSection } from "@/components/budgets/SavingsGoalsSection";
import type { SavingsGoalFormData } from "@/components/budgets/SavingsGoalForm";
import { SpendingBudgetTable } from "@/components/budgets/SpendingBudgetTable";
import { CategoryForm } from "@/components/categories/CategoryForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type BudgetsPageClientProps = {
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

export function BudgetsPageClient({ initialYear, initialMonth, initialPlans }: BudgetsPageClientProps) {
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
        budgetImpact={budgetImpacts[activeContext]}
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
      />
    </div>
  );
}

function BudgetContextView({
  budgetImpact,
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
}: {
  budgetImpact: BudgetImpactSummary | null;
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
}) {
  const content = contextContent[context];
  const [categoryForm, setCategoryForm] = useState<{ kind: "income" | "expense"; category?: Category } | null>(null);
  const [plannedAmount, setPlannedAmount] = useState(0);
  const [isRecurringIncomeBudget, setIsRecurringIncomeBudget] = useState(false);

  const closeCategoryForm = () => {
    setCategoryForm(null);
    setPlannedAmount(0);
    setIsRecurringIncomeBudget(false);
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

      <SectionCard
        description="Planeje tudo que deve entrar no mês. Esta soma vira a base do orçamento: todo dinheiro precisa de um destino."
        title="Renda do mês"
        action={<Button disabled={isLoading} onClick={() => setCategoryForm({ kind: "income" })}>Nova fonte de renda</Button>}
      >
        <IncomeBudgetTable
          disabled={isLoading}
          month={month}
          plan={plan}
          year={year}
          onDeleteCategory={(category) => onDeleteCategory(context, category.id)}
          onEditCategory={(category) => setCategoryForm({ kind: "income", category })}
          onChangePlannedAmount={(categoryId, plannedAmount) => onCategoryBudgetChange(context, categoryId, plannedAmount)}
          onToggleRecurrence={(categoryId, plannedAmount, recurrence) => onIncomeRecurrenceChange(context, categoryId, plannedAmount, recurrence)}
        />
      </SectionCard>

      <SectionCard
        description="Planeje reservas futuras sem misturar com gastos de cartão, PIX ou dinheiro."
        title="Metas e caixinhas"
      >
        <SavingsGoalsSection
          disabled={isLoading}
          plan={plan}
          onChangeContribution={(goalId, plannedAmount) => onChangeContribution(context, goalId, plannedAmount)}
          onCreateGoal={(data) => onCreateGoal(context, data)}
          onDeleteGoal={(goalId) => onDeleteGoal(context, goalId)}
          onUpdateGoal={(goalId, data) => onUpdateGoal(context, goalId, data)}
        />
      </SectionCard>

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
