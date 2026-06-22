import type { NextRequest } from "next/server.js";

import { getAuthSecret } from "../env.ts";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from "./constants.ts";

const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array) => bytes.reduce((value, byte) => value + byte.toString(16).padStart(2, "0"), "");

const toBytes = (value: string) => encoder.encode(value);

const isSameString = (left: string, right: string) => {
  const leftBytes = toBytes(left);
  const rightBytes = toBytes(right);

  if (leftBytes.length !== rightBytes.length) {
    return false;
  }

  let difference = 0;

  for (let index = 0; index < leftBytes.length; index += 1) {
    difference |= leftBytes[index] ^ rightBytes[index];
  }

  return difference === 0;
};

const importCsrfKey = () =>
  crypto.subtle.importKey("raw", toBytes(getAuthSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);

export const isMutationMethod = (method: string) => ["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase());

export async function createCsrfToken(sessionCookieValue: string) {
  const key = await importCsrfKey();
  const signature = await crypto.subtle.sign("HMAC", key, toBytes(sessionCookieValue));
  return toHex(new Uint8Array(signature));
}

export function getCsrfTokenFromRequest(request: NextRequest) {
  return request.cookies.get(CSRF_COOKIE_NAME)?.value ?? null;
}

export async function hasValidCsrfToken(request: NextRequest) {
  const sessionCookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const csrfCookieValue = getCsrfTokenFromRequest(request);
  const csrfHeaderValue = request.headers.get(CSRF_HEADER_NAME);

  if (!sessionCookieValue || !csrfCookieValue || !csrfHeaderValue) {
    return false;
  }

  const expectedToken = await createCsrfToken(sessionCookieValue);
  return isSameString(csrfCookieValue, csrfHeaderValue) && isSameString(csrfCookieValue, expectedToken);
}
