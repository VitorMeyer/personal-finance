import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { getObligationById, ObligationOwnershipError, updateObligation } from "@/lib/db/data-access";
import { deriveObligationState } from "@/lib/finance/obligations";
import { updateObligationSchema } from "@/lib/validations/obligation";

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
  const obligation = await getObligationById(user.id, id);

  if (!obligation) {
    return NextResponse.json({ error: "Obrigação não encontrada" }, { status: 404 });
  }

  const today = new Date().toISOString().slice(0, 10);

  return NextResponse.json({ ...obligation, state: deriveObligationState(obligation, today) });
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
  const parsed = updateObligationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  let obligation;
  try {
    obligation = await updateObligation(user.id, id, parsed.data);
  } catch (error) {
    if (error instanceof ObligationOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }

  if (!obligation) {
    return NextResponse.json({ error: "Obrigação não encontrada" }, { status: 404 });
  }

  const today = new Date().toISOString().slice(0, 10);

  return NextResponse.json({ ...obligation, state: deriveObligationState(obligation, today) });
}
