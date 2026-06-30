import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { getObligationById, updateObligation } from "@/lib/db/data-access";
import { deriveObligationState } from "@/lib/finance/obligations";

const payObligationSchema = z.object({
  paidAt: z.coerce.date({ error: "Data inválida" }).transform((date) => date.toISOString()),
});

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

  const obligation = await updateObligation(user.id, id, {
    status: "paid",
    paidAt: parsed.data.paidAt,
  });

  if (!obligation) {
    return NextResponse.json({ error: "Erro ao atualizar obrigação" }, { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);

  return NextResponse.json({ ...obligation, state: deriveObligationState(obligation, today) });
}
