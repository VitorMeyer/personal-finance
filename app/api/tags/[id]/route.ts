import { NextRequest, NextResponse } from "next/server";
import { getTagById, updateTag, deleteTag } from "@/lib/db/data-access";
import { updateTagSchema } from "@/lib/validations/tag";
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
  const tag = await getTagById(user.id, id);

  if (!tag) {
    return NextResponse.json({ error: "Tag não encontrada" }, { status: 404 });
  }

  return NextResponse.json(tag);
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
  const parsed = updateTagSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const tag = await updateTag(user.id, id, parsed.data);

  if (!tag) {
    return NextResponse.json({ error: "Tag não encontrada" }, { status: 404 });
  }

  return NextResponse.json(tag);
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
  const deleted = await deleteTag(user.id, id);

  if (!deleted) {
    return NextResponse.json({ error: "Tag não encontrada" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
