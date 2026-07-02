import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { CreditCardBillOwnershipError, getCreditCardBillById, updateCreditCardBill } from "@/lib/db/data-access";
import { payCreditCardBillSchema } from "@/lib/validations/credit-card-bill";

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

  if (existing.status === "paid") {
    return NextResponse.json({ error: "Fatura já está paga" }, { status: 422 });
  }

  if (existing.status === "canceled") {
    return NextResponse.json({ error: "Fatura cancelada não pode ser paga" }, { status: 422 });
  }

  const body = await request.json();
  const parsed = payCreditCardBillSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const updates: Record<string, unknown> = {
    status: "paid",
    paidAt: parsed.data.paidAt,
  };
  if (parsed.data.paymentTransactionId) {
    updates.paymentTransactionId = parsed.data.paymentTransactionId;
  }

  let bill;
  try {
    bill = await updateCreditCardBill(user.id, id, updates);
  } catch (error) {
    if (error instanceof CreditCardBillOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }

  if (!bill) {
    return NextResponse.json({ error: "Erro ao pagar fatura" }, { status: 500 });
  }

  return NextResponse.json(bill);
}
