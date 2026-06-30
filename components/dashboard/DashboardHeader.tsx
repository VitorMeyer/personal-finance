"use client";

import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toDate, getLatestTransactionDate } from "@/lib/shared/date-utils";
import type { Transaction } from "@/types/finance";

type DashboardHeaderProps = {
  userName: string;
  contextLabel: string;
  year: number;
  month: number;
  transactions: Transaction[];
  onYearChange: (year: number) => void;
  onMonthChange: (month: number) => void;
};

const monthLabels = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export function DashboardHeader({
  userName,
  contextLabel,
  year,
  month,
  transactions,
  onYearChange,
  onMonthChange,
}: DashboardHeaderProps) {
  const availableYears = useMemo(() => {
    const latestDate = getLatestTransactionDate(transactions);
    const years = transactions.map((t) => toDate(t.date).getUTCFullYear());

    return [...new Set([...years, latestDate.getUTCFullYear()])].sort(
      (a, b) => b - a,
    );
  }, [transactions]);

  return (
    <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Olá, {userName}
        </h1>
        <p className="text-sm text-muted-foreground">
          Visão consolidada — planejado vs realizado
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex min-h-10 items-center rounded-md border px-3 text-sm text-muted-foreground">
          Contexto:{" "}
          <span className="ml-1 font-medium text-foreground">
            {contextLabel}
          </span>
        </div>
        <Select
          value={String(year)}
          onValueChange={(v) => onYearChange(Number(v))}
        >
          <SelectTrigger className="w-28" aria-label="Ano">
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            {availableYears.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={String(month).padStart(2, "0")}
          onValueChange={(v) => onMonthChange(Number(v))}
        >
          <SelectTrigger className="w-36" aria-label="Mês">
            <SelectValue placeholder="Mês" />
          </SelectTrigger>
          <SelectContent>
            {monthLabels.map((label, i) => (
              <SelectItem key={label} value={String(i + 1).padStart(2, "0")}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </section>
  );
}
