import { NextRequest, NextResponse } from "next/server";
import { FinancialOwnershipError, getTransactionById, updateTransaction, deleteTransaction } from "@/lib/db/data-access";
import { updateTransactionSchema } from "@/lib/validations/transaction";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const { id } = await params;
  const transaction = await getTransactionById(user.id, id);

  if (!transaction) {
    return NextResponse.json({ error: "Transação não encontrada" }, { status: 404 });
  }

  return NextResponse.json(transaction);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = updateTransactionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const data = parsed.data;
  let transaction;
  try {
    transaction = await updateTransaction(user.id, id, {
      title: data.title,
      description: data.description,
      category: data.category,
      categoryId: data.categoryId,
      amount: data.amount,
      type: data.type,
      date: data.date,
      context: data.context,
      accountId: data.accountId,
      creditCardBillId: data.creditCardBillId,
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

  if (!transaction) {
    return NextResponse.json({ error: "Transação não encontrada" }, { status: 404 });
  }

  return NextResponse.json(transaction);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const { id } = await params;
  const deleted = await deleteTransaction(user.id, id);

  if (!deleted) {
    return NextResponse.json({ error: "Transação não encontrada" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
