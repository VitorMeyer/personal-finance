import { NextRequest, NextResponse } from "next/server";
import { AccountValidationError, getAllAccounts, createAccount } from "@/lib/db/data-access";
import { createAccountSchema } from "@/lib/validations/account";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const accounts = await getAllAccounts(user.id);
  return NextResponse.json(accounts);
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
  const parsed = createAccountSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const account = await createAccount(user.id, parsed.data);
    return NextResponse.json(account, { status: 201 });
  } catch (error) {
    if (error instanceof AccountValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
