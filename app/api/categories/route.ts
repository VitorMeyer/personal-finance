import { NextRequest, NextResponse } from "next/server";
import { CategoryValidationError, getAllCategories, createCategory } from "@/lib/db/data-access";
import { createCategorySchema } from "@/lib/validations/category";
import { AuthError, requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await requireAuth(request);
  } catch (error) {
    if (error instanceof AuthError) return unauthorizedResponse();
    throw error;
  }

  const categories = await getAllCategories(user.id);
  return NextResponse.json(categories);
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
  const parsed = createCategorySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const category = await createCategory(user.id, parsed.data);
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    if (error instanceof CategoryValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    throw error;
  }
}
