import { NextRequest, NextResponse } from "next/server";

import {
  getBudgetImpactByMonth,
  getCategoryById,
  getMonthlyBudgetPlan,
  upsertCategoryBudget,
  upsertTotalBudget,
} from "@/lib/db/data-access";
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

const parseCategoryBudgetBody = async (userId: string, body: unknown) => {
  if (!body || typeof body !== "object" || !("categoryId" in body) || typeof body.categoryId !== "string") {
    return categoryBudgetSchema.safeParse(body);
  }

  const category = await getCategoryById(userId, body.categoryId);
  return categoryBudgetSchema.safeParse({
    ...body,
    categoryKind: category?.kind,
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

  const { context, year, month } = parsed.data;
  const [plan, budgetImpact] = await Promise.all([
    getMonthlyBudgetPlan(user.id, parsed.data),
    getBudgetImpactByMonth(user.id, year, month),
  ]);

  const budgetImpactExpense = budgetImpact
    .filter((item) => item.direction === "expense")
    .reduce((total, item) => total + item.amount, 0);
  const budgetImpactIncome = budgetImpact
    .filter((item) => item.direction === "income")
    .reduce((total, item) => total + item.amount, 0);

  const budgetImpactBySource = Object.fromEntries(
    ["credit_card_bill", "obligation", "transaction"].map((source) => [
      source,
      budgetImpact.filter((item) => item.source === source),
    ]),
  ) as Record<string, typeof budgetImpact>;

  return NextResponse.json({
    ...plan,
    budgetImpactSummary: {
      context,
      year,
      month,
      expense: budgetImpactExpense,
      income: budgetImpactIncome,
      net: budgetImpactIncome - budgetImpactExpense,
      itemCount: budgetImpact.length,
      bySource: budgetImpactBySource,
      label: "Impacto financeiro real do mês (mês de pagamento)",
    },
  });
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
  const parsedCategoryBudget = await parseCategoryBudgetBody(user.id, body);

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
