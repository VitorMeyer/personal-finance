import type { Account, CreditCardBill, CreditCardBillStatus, Transaction } from "@/types/finance";

type CreditCardAccount = Pick<
  Account,
  "id" | "creditCardOpeningDay" | "creditCardDueDay" | "creditCardPaymentDay"
>;

export type CreditCardBillPeriod = {
  openingDate: string;
  closingDate: string;
  dueDate: string;
  expectedPaymentDate: string;
};

export type CreditCardBillReference = {
  year: number;
  month: number;
};

export type CreditCardBillDraft = CreditCardBillPeriod & {
  accountId: string;
  referenceYear: number;
  referenceMonth: number;
  status: CreditCardBillStatus;
  totalAmount: number;
};

export type CreditCardBillPaymentPatch = {
  id: string;
  status: "paid";
  paidAt: string;
  paymentTransactionId?: string;
};

export type CreditCardBillTotalPatch = {
  id: string;
  totalAmount: number;
};

const toDateKey = (value: Date) => value.toISOString().slice(0, 10);

const clampDayForMonth = (year: number, monthIndex: number, day: number) =>
  Math.min(day, new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate());

const createUtcDate = (year: number, monthIndex: number, day: number) =>
  new Date(Date.UTC(year, monthIndex, clampDayForMonth(year, monthIndex, day)));

const addMonths = (date: Date, months: number) =>
  createUtcDate(date.getUTCFullYear(), date.getUTCMonth() + months, date.getUTCDate());

const addDays = (date: Date, days: number) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));

const getRequiredCardDay = (value: number | undefined, fieldName: string) => {
  if (!value) throw new Error(`${fieldName} é obrigatório para cartão de crédito`);

  return value;
};

export const calculateBillPeriod = (
  account: CreditCardAccount,
  referenceYear: number,
  referenceMonth: number,
): CreditCardBillPeriod => {
  const openingDay = getRequiredCardDay(account.creditCardOpeningDay, "creditCardOpeningDay");
  const dueDay = getRequiredCardDay(account.creditCardDueDay, "creditCardDueDay");
  const paymentDay = account.creditCardPaymentDay ?? dueDay;
  const openingDate = createUtcDate(referenceYear, referenceMonth - 1, openingDay);
  const nextOpeningDate = addMonths(openingDate, 1);
  const closingDate = addDays(nextOpeningDate, -1);
  const dueDate = createUtcDate(nextOpeningDate.getUTCFullYear(), nextOpeningDate.getUTCMonth(), dueDay);
  const expectedPaymentDate = createUtcDate(
    nextOpeningDate.getUTCFullYear(),
    nextOpeningDate.getUTCMonth(),
    paymentDay,
  );

  return {
    openingDate: toDateKey(openingDate),
    closingDate: toDateKey(closingDate),
    dueDate: toDateKey(dueDate),
    expectedPaymentDate: toDateKey(expectedPaymentDate),
  };
};

export const getBillReference = (transactionDate: string | Date, account: CreditCardAccount): CreditCardBillReference => {
  const openingDay = getRequiredCardDay(account.creditCardOpeningDay, "creditCardOpeningDay");
  const date = transactionDate instanceof Date ? new Date(transactionDate) : new Date(transactionDate);
  const purchaseDay = date.getUTCDate();
  const openingDate = purchaseDay >= openingDay ? date : addMonths(date, -1);

  return {
    year: openingDate.getUTCFullYear(),
    month: openingDate.getUTCMonth() + 1,
  };
};

export const getOrCreateCreditCardBill = (
  account: CreditCardAccount,
  referenceYear: number,
  referenceMonth: number,
  existingBill?: CreditCardBill,
): CreditCardBill | CreditCardBillDraft => {
  if (existingBill) return existingBill;

  return {
    accountId: account.id,
    referenceYear,
    referenceMonth,
    status: "open",
    totalAmount: 0,
    ...calculateBillPeriod(account, referenceYear, referenceMonth),
  };
};

export const recalculateCreditCardBillTotal = (
  billId: string,
  transactions: Array<Pick<Transaction, "amount" | "creditCardBillId"> & Partial<Pick<Transaction, "type">>>,
): CreditCardBillTotalPatch => ({
  id: billId,
  totalAmount: transactions
    .filter((transaction) => transaction.creditCardBillId === billId)
    .reduce((total, transaction) => total + (transaction.type === "income" ? -transaction.amount : transaction.amount), 0),
});

export const payCreditCardBill = (
  billId: string,
  paidAt: string,
  paymentTransactionId?: string,
): CreditCardBillPaymentPatch => ({
  id: billId,
  status: "paid",
  paidAt,
  ...(paymentTransactionId ? { paymentTransactionId } : {}),
});
