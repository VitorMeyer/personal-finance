"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { BudgetPlanResult } from "@/lib/budgets/types";
import { calculateProgress, calculateRemaining } from "@/lib/budgets/calculations";
import type { SavingsGoal, SavingsGoalStatus } from "@/types/finance";
import { formatCurrency } from "@/components/dashboard/formatters";
import { SavingsGoalForm, type SavingsGoalFormData } from "@/components/budgets/SavingsGoalForm";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type SavingsGoalsSectionProps = {
  disabled?: boolean;
  plan: BudgetPlanResult;
  /** When true, skips the internal header (parent Card handles it). */
  embedded?: boolean;
  embeddedHeader?: {
    title: string;
    description: string;
  };
  onCreateGoal: (data: SavingsGoalFormData) => Promise<void>;
  onUpdateGoal: (goalId: string, data: SavingsGoalFormData) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onChangeContribution: (goalId: string, plannedAmount: number) => Promise<void>;
};

const statusConfig: Record<SavingsGoalStatus, { label: string; variant: "default" | "secondary" | "outline" | "ghost" }> = {
  active: { label: "Ativa", variant: "secondary" },
  paused: { label: "Pausada", variant: "outline" },
  completed: { label: "Concluída", variant: "default" },
  archived: { label: "Arquivada", variant: "ghost" },
};

export function SavingsGoalsSection({ disabled, plan, embedded = false, embeddedHeader, onCreateGoal, onUpdateGoal, onDeleteGoal, onChangeContribution }: SavingsGoalsSectionProps) {
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const contributionsByGoal = useMemo(
    () => new Map(plan.savingsContributions.map((contribution) => [contribution.goalId, contribution])),
    [plan.savingsContributions],
  );

  const handleSubmit = async (data: SavingsGoalFormData) => {
    if (editingGoal) {
      await onUpdateGoal(editingGoal.id, data);
    } else {
      await onCreateGoal(data);
    }
    setIsFormOpen(false);
    setEditingGoal(undefined);
  };

  const createButton = (
    <Button disabled={disabled} size={embedded ? "sm" : "default"} onClick={() => setIsFormOpen(true)}>
      <Plus className="size-4" aria-hidden="true" />
      Nova meta
    </Button>
  );

  const goalsContent = (
    <div className="space-y-4">
      {!embedded ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Metas de poupança</h2>
            <p className="text-sm text-muted-foreground">Caixinhas futuras ficam separadas dos gastos mensais.</p>
          </div>
          {createButton}
        </div>
      ) : null}

      {plan.savingsGoals.length ? (
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Meta</TableHead>
              <TableHead className="hidden text-right md:table-cell">Alvo</TableHead>
              <TableHead className="text-right">Guardado</TableHead>
              <TableHead className="hidden text-right md:table-cell">Sugerido/mês</TableHead>
              <TableHead className="text-right">Planejado/mês</TableHead>
              <TableHead className="hidden text-right md:table-cell">Falta</TableHead>
              <TableHead className="hidden md:table-cell">Prazo</TableHead>
              <TableHead>Progresso</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plan.savingsGoals.map((goal) => {
              const contribution = contributionsByGoal.get(goal.id);
              const remaining = calculateRemaining(goal.targetAmount, goal.currentSavedAmount);
              const progress = calculateProgress(goal.targetAmount, goal.currentSavedAmount);
              const suggestedContribution = getSuggestedMonthlyContribution(goal.dueDate, remaining);

              return (
                <TableRow key={goal.id}>
                  <TableCell className="font-medium">{goal.name}</TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{formatCurrency(goal.targetAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(goal.currentSavedAmount)}</TableCell>
                  <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">{formatCurrency(suggestedContribution)}</TableCell>
                  <TableCell className="min-w-36 text-right">
                    <MoneyInput ariaLabel="Contribuição mensal em reais" disabled={disabled} value={contribution?.plannedAmount ?? 0} onCommit={(value) => onChangeContribution(goal.id, value)} />
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{formatCurrency(Math.max(0, remaining))}</TableCell>
                  <TableCell className="hidden md:table-cell">{goal.dueDate ?? "—"}</TableCell>
                  <TableCell className="min-w-32"><ProgressBar value={progress} /></TableCell>
                  <TableCell><GoalStatusBadge status={goal.status} /></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button disabled={disabled} size="icon-sm" variant="ghost" onClick={() => { setEditingGoal(goal); setIsFormOpen(true); }}>
                        <Pencil className="size-4" aria-hidden="true" />
                        <span className="sr-only">Editar meta</span>
                      </Button>
                      <Button disabled={disabled} size="icon-sm" variant="ghost" onClick={() => onDeleteGoal(goal.id)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                        <span className="sr-only">Excluir meta</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhuma meta cadastrada para este contexto.</div>
      )}

    </div>
  );

  const formSheet = (
    <Sheet open={isFormOpen} onOpenChange={setIsFormOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editingGoal ? "Editar meta" : "Nova meta"}</SheetTitle>
            <SheetDescription>Defina o alvo, valor guardado e prazo da caixinha.</SheetDescription>
          </SheetHeader>
          <SavingsGoalForm goal={editingGoal} onCancel={() => setIsFormOpen(false)} onSubmit={handleSubmit} />
        </SheetContent>
      </Sheet>
  );

  if (embedded && embeddedHeader) {
    return (
      <>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{embeddedHeader.title}</CardTitle>
            <CardDescription>{embeddedHeader.description}</CardDescription>
          </div>
          {createButton}
        </CardHeader>
        <CardContent>{goalsContent}</CardContent>
        {formSheet}
      </>
    );
  }

  return (
    <>
      {goalsContent}
      {formSheet}
    </>
  );
}

function GoalStatusBadge({ status }: { status: SavingsGoalStatus }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

function getSuggestedMonthlyContribution(dueDate: string | undefined, remainingAmount: number) {
  if (!dueDate || remainingAmount <= 0) return 0;
  const today = new Date();
  const due = new Date(`${dueDate}T00:00:00.000Z`);
  const months = (due.getUTCFullYear() - today.getUTCFullYear()) * 12 + due.getUTCMonth() - today.getUTCMonth() + 1;
  return months > 0 ? Math.ceil(remainingAmount / months) : remainingAmount;
}
