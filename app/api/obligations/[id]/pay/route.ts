import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { getObligationById, ObligationOwnershipError, payObligation } from "@/lib/db/data-access";
import { deriveObligationState } from "@/lib/finance/obligations";
import { payObligationSchema } from "@/lib/validations/obligation";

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
  const existing = await getObligationById(user.id, id);

  if (!existing) {
    return NextResponse.json({ error: "Obrigação não encontrada" }, { status: 404 });
  }

  if (existing.status === "paid") {
    return NextResponse.json({ error: "Obrigação já foi paga" }, { status: 422 });
  }

  if (existing.status === "canceled") {
    return NextResponse.json({ error: "Obrigação cancelada não pode ser paga" }, { status: 422 });
  }

  const body = await request.json();
  const parsed = payObligationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  let result;
  try {
    result = await payObligation(user.id, id, {
      accountId: parsed.data.accountId ?? null,
      finalAmount: parsed.data.amount ?? null,
      note: parsed.data.note ?? null,
      paidAt: parsed.data.paidAt,
    });
  } catch (error) {
    if (error instanceof ObligationOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }

  const today = new Date().toISOString().slice(0, 10);

  return NextResponse.json({
    ...result.obligation,
    transactionId: result.transactionId,
    state: deriveObligationState(result.obligation, today),
  });
}
