import { NextRequest, NextResponse } from "next/server";
import { AccountValidationError, getAccountById, updateAccount, deleteAccount } from "@/lib/db/data-access";
import { updateAccountSchema } from "@/lib/validations/account";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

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
  const account = await getAccountById(user.id, id);

  if (!account) {
    return NextResponse.json({ error: "Conta não encontrada" }, { status: 404 });
  }

  return NextResponse.json(account);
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
  const parsed = updateAccountSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  let account;
  try {
    account = await updateAccount(user.id, id, parsed.data);
  } catch (error) {
    if (error instanceof AccountValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  if (!account) {
    return NextResponse.json({ error: "Conta não encontrada" }, { status: 404 });
  }

  return NextResponse.json(account);
}

export async function DELETE(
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
  const deleted = await deleteAccount(user.id, id);

  if (!deleted) {
    return NextResponse.json({ error: "Conta não encontrada" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
