import assert from "node:assert/strict";
import test from "node:test";

import {
  buildObligationProjectionKey,
  buildVirtualObligationId,
  getProjectedObligationDueDate,
  isRecurringObligationActiveForMonth,
  projectObligationForMonth,
  projectObligationsForMonth,
} from "./recurring-obligations.ts";

const rentObligation = {
  id: "obl-rent",
  title: "Aluguel",
  type: "payable" as const,
  status: "pending" as const,
  amount: 800000,
  dueDate: "2026-07-15",
  context: "personal" as const,
  description: "Contrato residencial",
  categoryId: "cat-home",
  accountId: "acc-main",
  recurrence: {
    frequency: "monthly" as const,
    interval: 1,
    startsAt: "2026-07-15",
  },
};

test("projectObligationForMonth creates August projection from July rent base", () => {
  // Arrange / Act
  const projection = projectObligationForMonth(rentObligation, 2026, 8);

  // Assert
  assert.deepEqual(projection, {
    id: "virtual:obl-rent:2026-08-15",
    title: "Aluguel",
    type: "payable",
    status: "pending",
    amount: 800000,
    dueDate: "2026-08-15",
    context: "personal",
    description: "Contrato residencial",
    categoryId: "cat-home",
    accountId: "acc-main",
    paidAt: null,
    isVirtualProjection: true,
    sourceObligationId: "obl-rent",
    projectionKey: "obl-rent:2026-08-15",
  });
});

test("projectObligationForMonth projects four years ahead without intermediate rows", () => {
  // Arrange / Act
  const projection = projectObligationForMonth(rentObligation, 2030, 7);

  // Assert
  assert.equal(projection?.dueDate, "2030-07-15");
  assert.equal(projection?.sourceObligationId, "obl-rent");
});

test("getProjectedObligationDueDate respects recurrence interval", () => {
  // Arrange
  const obligation = {
    ...rentObligation,
    recurrence: { ...rentObligation.recurrence, interval: 2 },
  };

  // Act / Assert
  assert.equal(getProjectedObligationDueDate(obligation, 2026, 8), null);
  assert.equal(getProjectedObligationDueDate(obligation, 2026, 9), "2026-09-15");
});

test("isRecurringObligationActiveForMonth rejects months before startsAt", () => {
  // Act / Assert
  assert.equal(isRecurringObligationActiveForMonth(rentObligation, 2026, 6), false);
});

test("getProjectedObligationDueDate respects endsAt", () => {
  // Arrange
  const obligation = {
    ...rentObligation,
    recurrence: { ...rentObligation.recurrence, endsAt: "2026-09-30" },
  };

  // Act / Assert
  assert.equal(getProjectedObligationDueDate(obligation, 2026, 9), "2026-09-15");
  assert.equal(getProjectedObligationDueDate(obligation, 2026, 10), null);
});

test("getProjectedObligationDueDate respects occurrences limit", () => {
  // Arrange
  const obligation = {
    ...rentObligation,
    recurrence: { ...rentObligation.recurrence, occurrences: 2 },
  };

  // Act / Assert
  assert.equal(getProjectedObligationDueDate(obligation, 2026, 8), "2026-08-15");
  assert.equal(getProjectedObligationDueDate(obligation, 2026, 9), null);
});

test("projectObligationForMonth returns null for canceled series", () => {
  // Arrange
  const obligation = { ...rentObligation, status: "canceled" as const };

  // Act / Assert
  assert.equal(projectObligationForMonth(obligation, 2026, 8), null);
});

test("projectObligationForMonth returns pending projection, not realized data", () => {
  // Arrange
  const paidBase = { ...rentObligation, status: "paid" as const };

  // Act
  const projection = projectObligationForMonth(paidBase, 2026, 8);

  // Assert
  assert.equal(projection?.status, "pending");
  assert.equal(projection?.paidAt, null);
});

test("projection key and virtual id are deterministic", () => {
  // Arrange / Act / Assert
  assert.equal(buildObligationProjectionKey("obl-rent", "2026-08-15"), "obl-rent:2026-08-15");
  assert.equal(buildVirtualObligationId("obl-rent", "2026-08-15"), "virtual:obl-rent:2026-08-15");
});

test("projectObligationsForMonth preserves payable and receivable fields", () => {
  // Arrange
  const receivable = {
    ...rentObligation,
    id: "obl-income",
    title: "Recebível",
    type: "receivable" as const,
    categoryId: "cat-income",
  };

  // Act
  const projections = projectObligationsForMonth([rentObligation, receivable], 2026, 8);

  // Assert
  assert.equal(projections.length, 2);
  assert.ok(projections.some((projection) => projection.type === "payable"));
  assert.ok(projections.some((projection) => projection.type === "receivable"));
  assert.ok(projections.every((projection) => projection.isVirtualProjection));
});
