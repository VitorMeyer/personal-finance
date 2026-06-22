import { NextRequest, NextResponse } from "next/server.js";

import { logAuditEvent } from "../../../../lib/audit.ts";
import { clearSessionCookie, destroySession, getSessionCookieValue } from "../../../../lib/auth/session.ts";
import { verifySessionToken } from "../../../../lib/auth/token.ts";

export async function POST(request: NextRequest) {
  const sessionCookieValue = getSessionCookieValue(request);
  const payload = sessionCookieValue ? await verifySessionToken(sessionCookieValue) : null;

  await destroySession(sessionCookieValue);

  const response = NextResponse.json({ success: true, data: { loggedOut: true } });
  clearSessionCookie(response);
  await logAuditEvent({
    userId: payload?.userId ?? null,
    action: "LOGOUT",
    resourceType: "user",
    resourceId: payload?.userId ?? null,
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip"),
    userAgent: request.headers.get("user-agent"),
  });
  return response;
}
