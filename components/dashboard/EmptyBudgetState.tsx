"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

type EmptyBudgetStateProps = {
  hasBudget: boolean;
};

export function EmptyBudgetState({ hasBudget }: EmptyBudgetStateProps) {
  if (hasBudget) return null;

  return (
    <div className="rounded-lg border border-dashed p-6 text-center">
      <p className="text-sm font-medium">
        Nenhum orçamento definido para este mês.
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Crie um orçamento mensal para comparar planejado, gasto real e saldo
        restante.
      </p>
      <Button asChild className="mt-4">
        <Link href="/settings/budgets">Criar orçamento</Link>
      </Button>
    </div>
  );
}
