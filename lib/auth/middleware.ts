import { NextRequest, NextResponse } from "next/server.js";

import { getCurrentUser } from "./session.ts";
import type { AuthUser } from "./users.ts";

export class AuthError extends Error {
  status = 401;

  constructor(message = "Não autenticado") {
    super(message);
    this.name = "AuthError";
  }
}

export async function requireAuth(request: NextRequest): Promise<AuthUser> {
  const user = await getCurrentUser(request);

  if (!user) {
    throw new AuthError();
  }

  return user;
}

export function unauthorizedResponse(message = "Não autenticado") {
  return NextResponse.json({ success: false, error: message }, { status: 401 });
}

export function forbiddenResponse(message = "Acesso negado") {
  return NextResponse.json({ success: false, error: message }, { status: 403 });
}
