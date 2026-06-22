"use client";

import { useState } from "react";
import type { SavingsGoal, SavingsGoalStatus } from "@/types/finance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { centsToDecimal, decimalToCents } from "@/lib/finance/currency";

export type SavingsGoalFormData = {
  name: string;
  targetAmount: number;
  currentSavedAmount: number;
  dueDate?: string;
  status: SavingsGoalStatus;
};

type SavingsGoalFormProps = {
  goal?: SavingsGoal;
  onSubmit: (data: SavingsGoalFormData) => Promise<void>;
  onCancel: () => void;
};

export function SavingsGoalForm({ goal, onSubmit, onCancel }: SavingsGoalFormProps) {
  const [name, setName] = useState(goal?.name ?? "");
  const [targetAmount, setTargetAmount] = useState(centsToDecimal(goal?.targetAmount ?? 0));
  const [currentSavedAmount, setCurrentSavedAmount] = useState(centsToDecimal(goal?.currentSavedAmount ?? 0));
  const [dueDate, setDueDate] = useState(goal?.dueDate ?? "");
  const [status, setStatus] = useState<SavingsGoalStatus>(goal?.status ?? "active");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await onSubmit({
        name,
        targetAmount: decimalToCents(targetAmount),
        currentSavedAmount: decimalToCents(currentSavedAmount),
        dueDate: dueDate || undefined,
        status,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar meta");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="space-y-4 px-6" onSubmit={handleSubmit}>
      {error ? <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div> : null}

      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="goal-name">Nome</label>
        <Input id="goal-name" required value={name} onChange={(event) => setName(event.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="goal-target">Alvo (R$)</label>
          <Input id="goal-target" inputMode="decimal" value={targetAmount} onChange={(event) => setTargetAmount(event.target.value)} />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="goal-current">Guardado (R$)</label>
          <Input id="goal-current" inputMode="decimal" value={currentSavedAmount} onChange={(event) => setCurrentSavedAmount(event.target.value)} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="goal-date">Prazo</label>
          <Input id="goal-date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Status</label>
          <Select value={status} onValueChange={(value) => setStatus(value as SavingsGoalStatus)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Ativa</SelectItem>
              <SelectItem value="paused">Pausada</SelectItem>
              <SelectItem value="completed">Concluída</SelectItem>
              <SelectItem value="archived">Arquivada</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button disabled={isSubmitting} type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button disabled={isSubmitting} type="submit">{isSubmitting ? "Salvando..." : goal ? "Atualizar meta" : "Criar meta"}</Button>
      </div>
    </form>
  );
}
