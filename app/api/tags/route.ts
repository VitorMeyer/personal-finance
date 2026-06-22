import { NextRequest, NextResponse } from "next/server";
import { getAllTags, createTag } from "@/lib/db/data-access";
import { createTagSchema } from "@/lib/validations/tag";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const tags = await getAllTags(user.id);
  return NextResponse.json(tags);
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
  const parsed = createTagSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const tag = await createTag(user.id, parsed.data);
  return NextResponse.json(tag, { status: 201 });
}
