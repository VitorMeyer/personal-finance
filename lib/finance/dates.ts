export type MonthReference = {
  year: number;
  month: number;
};

export type BillPeriod = {
  start: string;
  end: string;
};

const DATE_ONLY_LENGTH = 10;

const toDate = (value: Date | string) => (value instanceof Date ? new Date(value) : new Date(value));

const toUtcDate = (year: number, monthIndex: number, day: number) => new Date(Date.UTC(year, monthIndex, day));

const toDateKey = (value: Date) => value.toISOString().slice(0, DATE_ONLY_LENGTH);

export const getMonthKey = (date: Date | string): string => {
  const value = toDate(date);
  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

export const isDateInMonth = (date: Date | string, year: number, month: number): boolean => {
  const value = toDate(date);

  return value.getUTCFullYear() === year && value.getUTCMonth() + 1 === month;
};

export const isPastDue = (
  dueDate: Date | string,
  today: Date | string,
  status: "pending" | "paid" | "canceled" = "pending",
): boolean => {
  if (status !== "pending") return false;

  return toDateKey(toDate(dueDate)) < toDateKey(toDate(today));
};

export const calculateBillPeriod = (openingDate: Date | string): BillPeriod => {
  const start = toDate(openingDate);
  const end = toUtcDate(start.getUTCFullYear(), start.getUTCMonth() + 1, start.getUTCDate() - 1);

  return {
    start: toDateKey(start),
    end: toDateKey(end),
  };
};

export const getBillReference = (date: Date | string): MonthReference => {
  const value = toDate(date);

  return {
    year: value.getUTCFullYear(),
    month: value.getUTCMonth() + 1,
  };
};
