import { NextRequest, NextResponse } from "next/server";
import { getMonthlyBudgetPlan, upsertCategoryBudget, upsertTotalBudget } from "@/lib/db/data-access";
import { budgetMonthParamsSchema, categoryBudgetSchema, totalBudgetSchema } from "@/lib/validations/budget";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

const parseBudgetParams = (request: NextRequest) => {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  return budgetMonthParamsSchema.safeParse({
    context: params.context,
    year: Number(params.year),
    month: Number(params.month),
  });
};

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const parsed = parseBudgetParams(request);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  return NextResponse.json(await getMonthlyBudgetPlan(user.id, parsed.data));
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
  const parsedCategoryBudget = categoryBudgetSchema.safeParse(body);

  if (parsedCategoryBudget.success) {
    return NextResponse.json(await upsertCategoryBudget(user.id, parsedCategoryBudget.data), { status: 201 });
  }

  const parsedTotalBudget = totalBudgetSchema.safeParse(body);
  if (!parsedTotalBudget.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsedCategoryBudget.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  return NextResponse.json(await upsertTotalBudget(user.id, parsedTotalBudget.data), { status: 201 });
}
