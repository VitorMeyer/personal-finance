import assert from "node:assert/strict";
import test from "node:test";

import { getProjectedIncomeBudgetForMonth } from "./calculations.ts";
import type { MonthlyBudget } from "@/types/finance";

const monthlyBudget = (overrides: Partial<MonthlyBudget>): MonthlyBudget => ({
  id: overrides.id ?? "budget-1",
  context: overrides.context ?? "personal",
  year: overrides.year ?? 2026,
  month: overrides.month ?? 6,
  totalBudgetAmount: overrides.totalBudgetAmount ?? 0,
  categoryId: overrides.categoryId ?? "salary",
  plannedAmount: overrides.plannedAmount ?? 5_000_00,
  createdAt: overrides.createdAt ?? "2026-06-01T00:00:00.000Z",
  updatedAt: overrides.updatedAt ?? "2026-06-01T00:00:00.000Z",
  ...overrides,
});

test("getProjectedIncomeBudgetForMonth projects recurring income from June into July and August", () => {
  const budgets = [
    monthlyBudget({
      recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-06-01" },
    }),
  ];

  const july = getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 7);
  const august = getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 8);

  assert.equal(july?.plannedAmount, 5_000_00);
  assert.equal(july?.year, 2026);
  assert.equal(july?.month, 7);
  assert.equal(july && "isRecurringProjection" in july, true);
  assert.equal(august?.plannedAmount, 5_000_00);
  assert.equal(august?.year, 2026);
  assert.equal(august?.month, 8);
});

test("getProjectedIncomeBudgetForMonth uses explicit monthly override and returns to recurring value next month", () => {
  const budgets = [
    monthlyBudget({
      id: "budget-june",
      recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-06-01" },
    }),
    monthlyBudget({ id: "budget-july", year: 2026, month: 7, plannedAmount: 5_500_00 }),
  ];

  const july = getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 7);
  const august = getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 8);

  assert.equal(july?.plannedAmount, 5_500_00);
  assert.equal(july && "isRecurringProjection" in july, false);
  assert.equal(august?.plannedAmount, 5_000_00);
  assert.equal(august && "isRecurringProjection" in august, true);
});

test("getProjectedIncomeBudgetForMonth treats copied previous month as explicit row without duplicating projection", () => {
  const budgets = [
    monthlyBudget({
      id: "budget-june",
      recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-06-01" },
    }),
    monthlyBudget({ id: "budget-july-copy", year: 2026, month: 7 }),
  ];

  const july = getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 7);
  const august = getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 8);

  assert.equal(july?.id, "budget-july-copy");
  assert.equal(july && "isRecurringProjection" in july, false);
  assert.equal(august?.plannedAmount, 5_000_00);
  assert.equal(august && "isRecurringProjection" in august, true);
});

test("getProjectedIncomeBudgetForMonth does not project after recurrence is removed", () => {
  const budgets = [monthlyBudget({ recurrence: undefined })];

  assert.equal(getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 7), null);
});

test("getProjectedIncomeBudgetForMonth stops projections after recurrence end month", () => {
  const budgets = [
    monthlyBudget({
      recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-06-01", endsAt: "2026-07-01" },
    }),
  ];

  assert.equal(getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 7)?.plannedAmount, 5_000_00);
  assert.equal(getProjectedIncomeBudgetForMonth(budgets, "salary", 2026, 8), null);
});

test("getProjectedIncomeBudgetForMonth keeps one-off income out of future months", () => {
  const budgets = [monthlyBudget({ id: "bonus", categoryId: "bonus", plannedAmount: 2_000_00 })];

  assert.equal(getProjectedIncomeBudgetForMonth(budgets, "bonus", 2026, 7), null);
});
