import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import {
  getCreditCardBillWithTransactions,
  updateCreditCardBill,
} from "@/lib/db/data-access";
import { updateCreditCardBillSchema } from "@/lib/validations/credit-card-bill";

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
  const bill = await getCreditCardBillWithTransactions(user.id, id);

  if (!bill) {
    return NextResponse.json({ error: "Fatura não encontrada" }, { status: 404 });
  }

  return NextResponse.json(bill);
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
  const parsed = updateCreditCardBillSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const bill = await updateCreditCardBill(user.id, id, parsed.data);

  if (!bill) {
    return NextResponse.json({ error: "Fatura não encontrada" }, { status: 404 });
  }

  return NextResponse.json(bill);
}
