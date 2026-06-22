import { NextRequest, NextResponse } from "next/server";
import { upsertSavingsGoalContribution } from "@/lib/db/data-access";
import { savingsGoalContributionSchema } from "@/lib/validations/budget";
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
  const parsed = savingsGoalContributionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(await upsertSavingsGoalContribution(user.id, parsed.data), { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Savings goal not found for user") {
      return NextResponse.json({ error: "Meta não encontrada" }, { status: 404 });
    }

    throw error;
  }
}
