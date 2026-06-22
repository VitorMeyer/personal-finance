const BRL_FORMATTER = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const COMPACT_BRL_FORMATTER = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 1,
});

const DECIMAL_FORMATTER = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function parseBRLToCents(value: string) {
  const normalized = normalizeMoneyInput(value);
  if (!normalized) return 0;

  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
}

export function decimalToCents(value: string) {
  return parseBRLToCents(value);
}

export function centsToDecimal(value: number) {
  return DECIMAL_FORMATTER.format(value / 100);
}

export function formatCentsToBRL(value: number) {
  return BRL_FORMATTER.format(value / 100);
}

export function formatCompactCentsToBRL(value: number) {
  return COMPACT_BRL_FORMATTER.format(value / 100);
}

function normalizeMoneyInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const sign = trimmed.includes("-") ? "-" : "";
  const unsigned = trimmed.replace(/[^\d,.]/g, "");
  if (!unsigned) return "";

  const lastComma = unsigned.lastIndexOf(",");
  const lastDot = unsigned.lastIndexOf(".");
  const decimalSeparatorIndex = Math.max(lastComma, lastDot);

  if (decimalSeparatorIndex === -1) {
    return `${sign}${unsigned.replace(/\D/g, "")}`;
  }

  const separator = unsigned[decimalSeparatorIndex];
  const centsPart = unsigned.slice(decimalSeparatorIndex + 1).replace(/\D/g, "");
  const wholePart = unsigned.slice(0, decimalSeparatorIndex).replace(/\D/g, "");
  const hasDecimalPart =
    separator === "," ||
    (lastComma !== -1 && lastDot !== -1) ||
    (separator === "." && centsPart.length > 0 && centsPart.length <= 2);

  if (!hasDecimalPart) {
    return `${sign}${unsigned.replace(/\D/g, "")}`;
  }

  return `${sign}${wholePart || "0"}.${centsPart}`;
}
