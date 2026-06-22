import { NextRequest, NextResponse } from "next/server";
import { copyPreviousMonthBudget } from "@/lib/db/data-access";
import { budgetMonthParamsSchema } from "@/lib/validations/budget";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const body = await request.json();
  const parsed = budgetMonthParamsSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const result = await copyPreviousMonthBudget(user.id, parsed.data.context, parsed.data.year, parsed.data.month);
  return NextResponse.json(result, { status: 201 });
}
