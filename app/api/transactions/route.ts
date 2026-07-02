import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import {
  createTransaction,
  FinancialOwnershipError,
  getAllTransactions,
  getAccountById,
  getBudgetImpactByMonth,
  getCashflowByMonth,
  getTransactionsByConsumptionPeriod,
} from "@/lib/db/data-access";
import {
  createInstallmentPlan,
  getOrCreateBillForDate,
  recalculateBillsForTransactions,
} from "@/lib/finance/credit-card-pipeline";
import { createTransactionSchema } from "@/lib/validations/transaction";

const transactionFiltersSchema = z.object({
  view: z.enum(["consumption", "budget", "cashflow"]).default("consumption"),
  year: z.coerce.number().int().min(2020).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  creditCardBillId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const searchParams = new URL(request.url).searchParams;
  const parsed = transactionFiltersSchema.safeParse({
    view: searchParams.get("view") ?? undefined,
    year: searchParams.get("year") ?? undefined,
    month: searchParams.get("month") ?? undefined,
    creditCardBillId: searchParams.get("creditCardBillId") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Filtros inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { view, year, month, creditCardBillId } = parsed.data;

  if (view === "budget" && year !== undefined && month !== undefined) {
    const items = await getBudgetImpactByMonth(user.id, year, month);
    return NextResponse.json({ view: "budget", data: items });
  }

  if (view === "cashflow" && year !== undefined && month !== undefined) {
    const realized = await getCashflowByMonth(user.id, year, month, "realized");
    const projected = await getCashflowByMonth(user.id, year, month, "projected");
    return NextResponse.json({
      view: "cashflow",
      data: { realized, projected },
    });
  }

  let transactions = await getAllTransactions(user.id);

  if (year !== undefined && month !== undefined) {
    transactions = await getTransactionsByConsumptionPeriod(user.id, year, month);
  }

  if (creditCardBillId) {
    transactions = transactions.filter((txn) => txn.creditCardBillId === creditCardBillId);
  }

  return NextResponse.json({ view: "consumption", data: transactions });
}

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const body = await request.json();
  const parsed = createTransactionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const account = data.accountId ? await getAccountById(user.id, data.accountId) : null;

  if (data.accountId && !account) {
    return NextResponse.json({ error: "Conta não encontrada" }, { status: 400 });
  }

  const installmentCount = data.installmentCount ?? data.installment?.total ?? 1;
  const isCreditCardPurchase = account?.type === "credit_card" && data.type === "expense";

  if (installmentCount > 1 && !isCreditCardPurchase) {
    return NextResponse.json({ error: "Compra parcelada exige conta de cartão de crédito" }, { status: 400 });
  }

  if (isCreditCardPurchase && installmentCount > 1) {
    if (!data.accountId || !data.categoryId) {
      return NextResponse.json({ error: "Conta e categoria são obrigatórias para compra parcelada" }, { status: 400 });
    }

    const result = await createInstallmentPlan(user.id, {
      userId: user.id,
      accountId: data.accountId,
      categoryId: data.categoryId,
      description: data.description ?? data.title,
      amount: data.amount,
      date: data.purchaseDate ?? data.date,
      installmentCount,
      context: data.context ?? account.context,
    });
    const updatedBills = await recalculateBillsForTransactions(
      user.id,
      result.transactions.map((transaction) => transaction.id),
    );

    return NextResponse.json({ ...result, creditCardBills: updatedBills }, { status: 201 });
  }

  const isSingleCreditCardPurchase = isCreditCardPurchase && installmentCount === 1;
  const linkedBill =
    isSingleCreditCardPurchase && !data.creditCardBillId
      ? await getOrCreateBillForDate(user.id, data.accountId!, data.date)
      : null;
  let transaction;
  try {
    transaction = await createTransaction(user.id, {
      title: data.title,
      description: data.description,
      category: data.category,
      categoryId: data.categoryId,
      amount: data.amount,
      type: data.type,
      date: data.date,
      context: data.context,
      accountId: data.accountId,
      creditCardBillId: data.creditCardBillId ?? linkedBill?.id,
      tagIds: data.tagIds,
      recurrenceJson: data.recurrence ? JSON.stringify(data.recurrence) : undefined,
      installmentJson: data.installment ? JSON.stringify(data.installment) : undefined,
      reimbursementJson: data.reimbursement ? JSON.stringify(data.reimbursement) : undefined,
    });
  } catch (error) {
    if (error instanceof FinancialOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }
  const updatedBills = transaction.creditCardBillId
    ? await recalculateBillsForTransactions(user.id, [transaction.id])
    : [];
  const creditCardBill = updatedBills.find((bill) => bill.id === transaction.creditCardBillId) ?? linkedBill;

  return NextResponse.json(creditCardBill ? { ...transaction, creditCardBill } : transaction, { status: 201 });
}
