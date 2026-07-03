import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { getObligationById, ObligationOwnershipError, updateObligation } from "@/lib/db/data-access";
import { deriveObligationState } from "@/lib/finance/obligations";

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
    return NextResponse.json({ error: "Obrigação já paga não pode ser cancelada" }, { status: 422 });
  }

  if (existing.status === "canceled") {
    return NextResponse.json({ error: "Obrigação já está cancelada" }, { status: 422 });
  }

  let obligation;
  try {
    obligation = await updateObligation(user.id, id, {
      status: "canceled",
    });
  } catch (error) {
    if (error instanceof ObligationOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }

  if (!obligation) {
    return NextResponse.json({ error: "Erro ao cancelar obrigação" }, { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);

  return NextResponse.json({ ...obligation, state: deriveObligationState(obligation, today) });
}
