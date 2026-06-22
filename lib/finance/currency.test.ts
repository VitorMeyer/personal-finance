import assert from "node:assert/strict";
import test from "node:test";

import {
  centsToDecimal,
  decimalToCents,
  formatCentsToBRL,
  formatCompactCentsToBRL,
  parseBRLToCents,
} from "./currency.ts";

test("parseBRLToCents converts Brazilian decimal values to integer cents", () => {
  // Arrange
  const value = "1.500,50";

  // Act
  const result = parseBRLToCents(value);

  // Assert
  assert.equal(result, 150050);
});

test("parseBRLToCents converts plain decimal input to integer cents", () => {
  // Arrange
  const value = "800.00";

  // Act
  const result = parseBRLToCents(value);

  // Assert
  assert.equal(result, 80000);
});

test("parseBRLToCents converts comma decimal input to integer cents", () => {
  // Arrange
  const value = "800,00";

  // Act
  const result = parseBRLToCents(value);

  // Assert
  assert.equal(result, 80000);
});

test("parseBRLToCents rounds fractional cents", () => {
  // Arrange
  const value = "10,999";

  // Act
  const result = parseBRLToCents(value);

  // Assert
  assert.equal(result, 1100);
});

test("parseBRLToCents preserves negative values for migration and import boundaries", () => {
  // Arrange
  const value = "-R$ 123,45";

  // Act
  const result = parseBRLToCents(value);

  // Assert
  assert.equal(result, -12345);
});

test("parseBRLToCents returns zero for invalid input", () => {
  // Arrange
  const value = "abc";

  // Act
  const result = parseBRLToCents(value);

  // Assert
  assert.equal(result, 0);
});

test("decimalToCents remains a compatibility alias for parseBRLToCents", () => {
  // Arrange
  const value = "800,00";

  // Act
  const result = decimalToCents(value);

  // Assert
  assert.equal(result, 80000);
});

test("centsToDecimal formats cents as a pt-BR decimal string", () => {
  // Arrange
  const value = 80000;

  // Act
  const result = centsToDecimal(value);

  // Assert
  assert.equal(result, "800,00");
});

test("formatCentsToBRL formats integer cents as BRL currency", () => {
  // Arrange
  const value = 80000;

  // Act
  const result = formatCentsToBRL(value);

  // Assert
  assert.equal(result, "R$ 800,00");
});

test("formatCentsToBRL formats large values without changing scale", () => {
  // Arrange
  const value = 8000000;

  // Act
  const result = formatCentsToBRL(value);

  // Assert
  assert.equal(result, "R$ 80.000,00");
});

test("formatCompactCentsToBRL formats compact currency from cents", () => {
  // Arrange
  const value = 150000;

  // Act
  const result = formatCompactCentsToBRL(value);

  // Assert
  assert.equal(result, "R$ 1,5 mil");
});
