import assert from "node:assert/strict";
import test from "node:test";

import { calculateBillPeriod, getBillReference, getMonthKey, isDateInMonth, isPastDue } from "./dates.ts";

test("getMonthKey returns YYYY-MM for grouping", () => {
  // Arrange
  const date = "2026-06-23T12:00:00.000Z";

  // Act
  const result = getMonthKey(date);

  // Assert
  assert.equal(result, "2026-06");
});

test("isDateInMonth returns true when date belongs to month", () => {
  // Arrange
  const date = "2026-07-05";

  // Act
  const result = isDateInMonth(date, 2026, 7);

  // Assert
  assert.equal(result, true);
});

test("isDateInMonth returns false for another month", () => {
  // Arrange
  const date = "2026-07-05";

  // Act
  const result = isDateInMonth(date, 2026, 6);

  // Assert
  assert.equal(result, false);
});

test("isPastDue derives overdue only for pending obligations", () => {
  // Arrange
  const dueDate = "2026-07-05";
  const today = "2026-07-06";

  // Act
  const result = isPastDue(dueDate, today, "pending");

  // Assert
  assert.equal(result, true);
});

test("isPastDue does not mark paid obligations as overdue", () => {
  // Arrange
  const dueDate = "2026-07-05";
  const today = "2026-07-06";

  // Act
  const result = isPastDue(dueDate, today, "paid");

  // Assert
  assert.equal(result, false);
});

test("calculateBillPeriod returns opening date through day before next opening", () => {
  // Arrange
  const openingDate = "2026-06-21";

  // Act
  const result = calculateBillPeriod(openingDate);

  // Assert
  assert.deepEqual(result, {
    start: "2026-06-21",
    end: "2026-07-20",
  });
});

test("getBillReference returns year and month for a date", () => {
  // Arrange
  const date = "2026-07-28";

  // Act
  const result = getBillReference(date);

  // Assert
  assert.deepEqual(result, { year: 2026, month: 7 });
});
