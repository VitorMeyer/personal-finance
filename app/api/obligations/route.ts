import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import {
  createObligation,
  getObligations,
  ObligationOwnershipError,
} from "@/lib/db/data-access";
import { deriveObligationState } from "@/lib/finance/obligations";
import {
  createObligationSchema,
  obligationFiltersSchema,
} from "@/lib/validations/obligation";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const searchParams = new URL(request.url).searchParams;
  const filters = obligationFiltersSchema.safeParse({
    type: searchParams.get("type") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    context: searchParams.get("context") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    overdue: searchParams.has("overdue") ? searchParams.get("overdue") === "true" : undefined,
    source: searchParams.get("source") ?? undefined,
    categoryId: searchParams.get("categoryId") ?? undefined,
    accountId: searchParams.get("accountId") ?? undefined,
    year: searchParams.get("year") ? Number(searchParams.get("year")) : undefined,
    month: searchParams.get("month") ? Number(searchParams.get("month")) : undefined,
  });

  if (!filters.success) {
    return NextResponse.json(
      { error: "Filtros inválidos", details: filters.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const obligations = await getObligations(user.id, filters.data);
  const today = new Date().toISOString().slice(0, 10);
  const enriched = obligations.map((obligation) => ({
    ...obligation,
    state: deriveObligationState(obligation, today),
  }));

  return NextResponse.json(enriched);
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
  const parsed = createObligationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  let obligation;
  try {
    obligation = await createObligation(user.id, parsed.data);
  } catch (error) {
    if (error instanceof ObligationOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }
  const today = new Date().toISOString().slice(0, 10);

  return NextResponse.json(
    { ...obligation, state: deriveObligationState(obligation, today) },
    { status: 201 },
  );
}
