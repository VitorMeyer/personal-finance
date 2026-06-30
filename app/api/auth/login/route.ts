import { NextRequest, NextResponse } from "next/server.js";

import { logAuditEvent } from "../../../../lib/audit.ts";
import { verifyPassword } from "../../../../lib/auth/password.ts";
import { createSession, setSessionCookie } from "../../../../lib/auth/session.ts";
import { getUserByEmail, toAuthUser } from "../../../../lib/auth/users.ts";
import { loginSchema } from "../../../../lib/validations/auth.ts";

const invalidCredentialsResponse = () =>
  NextResponse.json({ success: false, error: "Credenciais inválidas" }, { status: 401 });

const getRequestMetadata = (request: NextRequest) => ({
  ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip"),
  userAgent: request.headers.get("user-agent"),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "JSON inválido" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Dados inválidos", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const user = await getUserByEmail(parsed.data.email);
    if (!user) {
      console.warn("LOGIN_FAILED: user not found for email", parsed.data.email);
      await logAuditEvent({ action: "LOGIN_FAILED", resourceType: "auth", details: { reason: "user_not_found" }, ...getRequestMetadata(request) });
      return invalidCredentialsResponse();
    }

    const isValidPassword = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!isValidPassword) {
      console.warn("LOGIN_FAILED: invalid password for user", user.id);
      await logAuditEvent({ userId: user.id, action: "LOGIN_FAILED", resourceType: "auth", details: { reason: "invalid_password" }, ...getRequestMetadata(request) });
      return invalidCredentialsResponse();
    }

    const session = await createSession(user.id);
    const response = NextResponse.json({ success: true, data: { user: toAuthUser(user) } });
    setSessionCookie(response, session.cookieValue, session.csrfToken, session.expiresAt);
    await logAuditEvent({ userId: user.id, action: "LOGIN", resourceType: "user", resourceId: user.id, ...getRequestMetadata(request) });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível fazer login";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
