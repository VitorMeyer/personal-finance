import { and, eq, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server.js";

import { logAuditEvent } from "../audit.ts";
import { getAuthSessionDays, isProduction } from "../env.ts";
import { db } from "../db/client.ts";
import { sessions, type DbSession } from "../db/schema.ts";
import { createCsrfToken } from "./csrf.ts";
import { getUserById, toAuthUser, type AuthUser } from "./users.ts";
import { decodeSessionId, signSessionToken, verifySessionToken } from "./token.ts";
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from "./constants.ts";

export { SESSION_COOKIE_NAME };

const nowIso = () => new Date().toISOString();

const getExpiresAt = () => {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + getAuthSessionDays());
  return expiresAt;
};

const isSessionExpired = (session: DbSession) => new Date(session.expiresAt).getTime() <= Date.now();

const deleteSession = async (sessionId: string) => {
  await db.delete(sessions).where(eq(sessions.id, sessionId));
};

export async function createSession(
  userId: string,
): Promise<{ session: DbSession; cookieValue: string; csrfToken: string; expiresAt: Date }> {
  const expiresAt = getExpiresAt();
  const sessionId = `session-${randomUUID()}`;
  const tokenJti = `jti-${randomUUID()}`;
  const createdAt = nowIso();

  const [session] = await db
    .insert(sessions)
    .values({
      id: sessionId,
      userId,
      tokenJti,
      expiresAt: expiresAt.toISOString(),
      createdAt,
      revokedAt: null,
    })
    .returning();

  if (!session) {
    throw new Error("Falha ao criar sessão");
  }

  const cookieValue = await signSessionToken({ sessionId, userId, tokenJti }, expiresAt);
  const csrfToken = await createCsrfToken(cookieValue);
  await logAuditEvent({
    userId,
    action: "SESSION_CREATED",
    resourceType: "session",
    resourceId: session.id,
  });
  return { session, cookieValue, csrfToken, expiresAt };
}

export async function validateSession(cookieValue?: string | null): Promise<AuthUser | null> {
  if (!cookieValue) return null;

  const payload = await verifySessionToken(cookieValue);
  if (!payload) return null;

  const [session] = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.id, payload.sessionId),
        eq(sessions.userId, payload.userId),
        eq(sessions.tokenJti, payload.tokenJti),
        isNull(sessions.revokedAt),
      ),
    )
    .limit(1);

  if (!session) return null;

  if (isSessionExpired(session)) {
    await deleteSession(session.id);
    return null;
  }

  const user = await getUserById(session.userId);
  if (!user) {
    await deleteSession(session.id);
    return null;
  }

  return toAuthUser(user);
}

export async function destroySession(cookieValue?: string | null): Promise<void> {
  if (!cookieValue) return;

  const verified = await verifySessionToken(cookieValue);
  const userId = verified?.userId ?? null;
  const sessionId = verified?.sessionId ?? decodeSessionId(cookieValue);
  if (sessionId) {
    await deleteSession(sessionId);
    await logAuditEvent({
      userId,
      action: "SESSION_DESTROYED",
      resourceType: "session",
      resourceId: sessionId,
    });
  }
}

export function getSessionCookieValue(request: NextRequest) {
  return request.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser(request: NextRequest) {
  return validateSession(getSessionCookieValue(request));
}

export function setSessionCookie(response: NextResponse, cookieValue: string, csrfToken: string, expiresAt: Date) {
  response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    expires: expiresAt,
  });

  response.cookies.set(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    maxAge: 0,
  });

  response.cookies.set(CSRF_COOKIE_NAME, "", {
    httpOnly: false,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    maxAge: 0,
  });
}
