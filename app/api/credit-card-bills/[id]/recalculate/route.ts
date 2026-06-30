import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { getAllTransactions, getCreditCardBillById, updateCreditCardBill } from "@/lib/db/data-access";
import { recalculateCreditCardBillTotal } from "@/lib/finance/credit-card-bills";

export async function POST(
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
  const existing = await getCreditCardBillById(user.id, id);

  if (!existing) {
    return NextResponse.json({ error: "Fatura não encontrada" }, { status: 404 });
  }

  const userTransactions = await getAllTransactions(user.id);
  const { totalAmount } = recalculateCreditCardBillTotal(id, userTransactions);

  const bill = await updateCreditCardBill(user.id, id, { totalAmount });

  if (!bill) {
    return NextResponse.json({ error: "Erro ao recalcular fatura" }, { status: 500 });
  }

  return NextResponse.json(bill);
}
