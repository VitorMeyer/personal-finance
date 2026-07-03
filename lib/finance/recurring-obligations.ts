import type { BudgetMonthObligation } from "@/lib/budgets/types";
import type { Obligation, Recurrence } from "@/types/finance";

export type VirtualBudgetMonthObligation = BudgetMonthObligation & {
  isVirtualProjection: true;
  sourceObligationId: string;
  projectionKey: string;
};

type RecurringObligation = Pick<
  Obligation,
  | "id"
  | "title"
  | "type"
  | "status"
  | "amount"
  | "dueDate"
  | "context"
  | "description"
  | "categoryId"
  | "accountId"
  | "recurrence"
>;

type MonthParams = {
  year: number;
  month: number;
};

const DATE_KEY_LENGTH = 10;

const getDateKey = (value: string): string => value.slice(0, DATE_KEY_LENGTH);

const parseDateKey = (value: string) => {
  const [year, month, day] = getDateKey(value).split("-").map(Number);

  return { year, month, day };
};

const getMonthIndex = ({ year, month }: MonthParams): number => year * 12 + month - 1;

const getMonthsBetween = (from: MonthParams, to: MonthParams): number =>
  getMonthIndex(to) - getMonthIndex(from);

const getLastDayOfMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

const toDateKey = (year: number, month: number, day: number): string => {
  const boundedDay = Math.min(day, getLastDayOfMonth(year, month));
  const normalizedMonth = String(month).padStart(2, "0");
  const normalizedDay = String(boundedDay).padStart(2, "0");

  return `${year}-${normalizedMonth}-${normalizedDay}`;
};

const isBeforeMonth = (date: MonthParams, target: MonthParams): boolean =>
  getMonthIndex(date) < getMonthIndex(target);

const isAfterMonth = (date: MonthParams, target: MonthParams): boolean =>
  getMonthIndex(date) > getMonthIndex(target);

const getRecurrenceStart = (obligation: RecurringObligation): string =>
  obligation.recurrence?.startsAt ?? obligation.dueDate;

const isSupportedRecurrence = (recurrence?: Recurrence): recurrence is Recurrence & { frequency: "monthly" } =>
  recurrence?.frequency === "monthly";

const getOccurrenceNumber = (recurrence: Recurrence, targetMonth: MonthParams): number | null => {
  const start = parseDateKey(recurrence.startsAt);
  const startMonth = { year: start.year, month: start.month };
  const monthOffset = getMonthsBetween(startMonth, targetMonth);
  const interval = recurrence.interval ?? 1;

  if (monthOffset < 0 || interval < 1 || monthOffset % interval !== 0) return null;

  return monthOffset / interval + 1;
};

export const getProjectedObligationDueDate = (
  obligation: RecurringObligation,
  year: number,
  month: number,
): string | null => {
  const recurrence = obligation.recurrence;
  if (!isSupportedRecurrence(recurrence)) return null;

  const targetMonth = { year, month };
  const start = parseDateKey(getRecurrenceStart(obligation));
  const startMonth = { year: start.year, month: start.month };
  if (isBeforeMonth(targetMonth, startMonth)) return null;

  if (recurrence.endsAt) {
    const end = parseDateKey(recurrence.endsAt);
    if (isAfterMonth(targetMonth, { year: end.year, month: end.month })) return null;
  }

  const occurrenceNumber = getOccurrenceNumber(recurrence, targetMonth);
  if (!occurrenceNumber || occurrenceNumber === 1) return null;
  if (recurrence.occurrences && occurrenceNumber > recurrence.occurrences) return null;

  return toDateKey(year, month, start.day);
};

export const isRecurringObligationActiveForMonth = (
  obligation: RecurringObligation,
  year: number,
  month: number,
): boolean => getProjectedObligationDueDate(obligation, year, month) !== null;

export const buildObligationProjectionKey = (sourceObligationId: string, dueDate: string): string =>
  `${sourceObligationId}:${getDateKey(dueDate)}`;

export const buildVirtualObligationId = (sourceObligationId: string, dueDate: string): string =>
  `virtual:${buildObligationProjectionKey(sourceObligationId, dueDate)}`;

export const projectObligationForMonth = (
  obligation: RecurringObligation,
  year: number,
  month: number,
): VirtualBudgetMonthObligation | null => {
  if (obligation.status === "canceled") return null;

  const dueDate = getProjectedObligationDueDate(obligation, year, month);
  if (!dueDate) return null;

  return {
    id: buildVirtualObligationId(obligation.id, dueDate),
    title: obligation.title,
    type: obligation.type,
    status: "pending",
    amount: obligation.amount,
    dueDate,
    context: obligation.context,
    description: obligation.description ?? null,
    categoryId: obligation.categoryId ?? null,
    accountId: obligation.accountId ?? null,
    paidAt: null,
    isVirtualProjection: true,
    sourceObligationId: obligation.id,
    projectionKey: buildObligationProjectionKey(obligation.id, dueDate),
  };
};

export const projectObligationsForMonth = (
  obligations: RecurringObligation[],
  year: number,
  month: number,
): VirtualBudgetMonthObligation[] =>
  obligations.flatMap((obligation) => {
    const projection = projectObligationForMonth(obligation, year, month);
    return projection ? [projection] : [];
  });
