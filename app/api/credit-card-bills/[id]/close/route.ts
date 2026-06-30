import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { getAllTransactions, getCreditCardBillById, updateCreditCardBill } from "@/lib/db/data-access";
import { recalculateCreditCardBillTotal } from "@/lib/finance/credit-card-bills";
import { closeCreditCardBillSchema } from "@/lib/validations/credit-card-bill";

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

  if (existing.status !== "open") {
    return NextResponse.json(
      { error: `Fatura com status "${existing.status}" não pode ser fechada` },
      { status: 422 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = closeCreditCardBillSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const userTransactions = await getAllTransactions(user.id);
  const { totalAmount } = recalculateCreditCardBillTotal(id, userTransactions);

  const updates: Record<string, unknown> = { status: "closed", totalAmount };
  if (parsed.data.closingDate) updates.closingDate = parsed.data.closingDate;

  const bill = await updateCreditCardBill(user.id, id, updates);

  if (!bill) {
    return NextResponse.json({ error: "Erro ao fechar fatura" }, { status: 500 });
  }

  return NextResponse.json(bill);
}
