import { NextRequest, NextResponse } from "next/server";
import { createSavingsGoal, FinancialOwnershipError, getAllSavingsGoals } from "@/lib/db/data-access";
import { financeContextSchema, savingsGoalSchema } from "@/lib/validations/budget";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const context = request.nextUrl.searchParams.get("context");

  if (context) {
    const parsed = financeContextSchema.safeParse(context);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    return NextResponse.json(await getAllSavingsGoals(user.id, parsed.data));
  }

  return NextResponse.json(await getAllSavingsGoals(user.id));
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
  const parsed = savingsGoalSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(await createSavingsGoal(user.id, parsed.data), { status: 201 });
  } catch (error) {
    if (error instanceof FinancialOwnershipError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    throw error;
  }
}
