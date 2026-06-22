import { NextRequest, NextResponse } from "next/server.js";

import { hashPassword } from "../../../../lib/auth/password.ts";
import { createSession, setSessionCookie } from "../../../../lib/auth/session.ts";
import { createUser, getUserByEmail } from "../../../../lib/auth/users.ts";
import { registerSchema } from "../../../../lib/validations/auth.ts";

const invalidJsonResponse = () => NextResponse.json({ success: false, error: "JSON inválido" }, { status: 400 });

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidJsonResponse();
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    if (await getUserByEmail(parsed.data.email)) {
      return NextResponse.json({ success: false, error: "Email já cadastrado" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await createUser({ email: parsed.data.email, passwordHash, name: parsed.data.name });
    const session = await createSession(user.id);
    const response = NextResponse.json({ success: true, data: { user } }, { status: 201 });
    setSessionCookie(response, session.cookieValue, session.csrfToken, session.expiresAt);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível criar usuário";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
