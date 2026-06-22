import { NextRequest, NextResponse } from "next/server";
import { getAllTransactions, createTransaction } from "@/lib/db/data-access";
import { createTransactionSchema } from "@/lib/validations/transaction";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const transactions = await getAllTransactions(user.id);
  return NextResponse.json(transactions);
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
  const transaction = await createTransaction(user.id, {
    title: data.title,
    description: data.description,
    category: data.category,
    categoryId: data.categoryId,
    amount: data.amount,
    type: data.type,
    date: data.date,
    context: data.context,
    accountId: data.accountId,
    tagIds: data.tagIds,
    recurrenceJson: data.recurrence ? JSON.stringify(data.recurrence) : undefined,
    installmentJson: data.installment ? JSON.stringify(data.installment) : undefined,
    reimbursementJson: data.reimbursement ? JSON.stringify(data.reimbursement) : undefined,
  });

  return NextResponse.json(transaction, { status: 201 });
}
