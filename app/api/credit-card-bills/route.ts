import { NextRequest, NextResponse } from "next/server";

import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";
import { createCreditCardBill, CreditCardBillOwnershipError, getCreditCardBills } from "@/lib/db/data-access";
import { createCreditCardBillSchema, creditCardBillFiltersSchema } from "@/lib/validations/credit-card-bill";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const searchParams = new URL(request.url).searchParams;
  const filters = creditCardBillFiltersSchema.safeParse({
    accountId: searchParams.get("accountId") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    year: searchParams.get("year") ? Number(searchParams.get("year")) : undefined,
    month: searchParams.get("month") ? Number(searchParams.get("month")) : undefined,
  });

  if (!filters.success) {
    return NextResponse.json(
      { error: "Filtros inválidos", details: filters.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const bills = await getCreditCardBills(user.id, filters.data);

  return NextResponse.json(bills);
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
  const parsed = createCreditCardBillSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  let bill;
  try {
    bill = await createCreditCardBill(user.id, parsed.data);
  } catch (error) {
    if (error instanceof CreditCardBillOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }

  return NextResponse.json(bill, { status: 201 });
}
