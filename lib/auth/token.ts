import { jwtVerify, decodeJwt, SignJWT } from "jose";

import { getAuthSecret } from "../env.ts";

export type SessionTokenPayload = {
  sessionId: string;
  userId: string;
  tokenJti: string;
};

const getJwtSecret = () => new TextEncoder().encode(getAuthSecret());

export async function signSessionToken(payload: SessionTokenPayload, expiresAt: Date) {
  return new SignJWT({ sessionId: payload.sessionId, userId: payload.userId })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(payload.tokenJti)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getJwtSecret());
}

export async function verifySessionToken(cookieValue: string): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(cookieValue, getJwtSecret());

    if (typeof payload.sessionId !== "string" || typeof payload.userId !== "string" || typeof payload.jti !== "string") {
      return null;
    }

    return {
      sessionId: payload.sessionId,
      userId: payload.userId,
      tokenJti: payload.jti,
    };
  } catch {
    return null;
  }
}

export function decodeSessionId(cookieValue: string) {
  try {
    const payload = decodeJwt(cookieValue);
    return typeof payload.sessionId === "string" ? payload.sessionId : null;
  } catch {
    return null;
  }
}
