import { NextRequest, NextResponse } from "next/server.js";

import { hasValidCsrfToken, isMutationMethod } from "./lib/auth/csrf.ts";
import { checkRateLimit, getRateLimitKey } from "./lib/rate-limit.ts";
import { SESSION_COOKIE_NAME } from "./lib/auth/constants.ts";
import { verifySessionToken } from "./lib/auth/token.ts";

const PUBLIC_PAGE_PATHS = new Set(["/login", "/register"]);
const PUBLIC_API_PATHS = new Set(["/api/auth/login", "/api/auth/register"]);

const isStaticAsset = (pathname: string) =>
  pathname.startsWith("/_next") || pathname === "/favicon.ico" || /\.[a-zA-Z0-9]+$/.test(pathname);

const isPublicPath = (pathname: string) =>
  isStaticAsset(pathname) || PUBLIC_PAGE_PATHS.has(pathname) || PUBLIC_API_PATHS.has(pathname);

const unauthorizedApiResponse = () =>
  NextResponse.json({ success: false, error: "Não autenticado" }, { status: 401 });

const forbiddenApiResponse = () =>
  NextResponse.json({ success: false, error: "Token CSRF inválido" }, { status: 403 });

const rateLimitApiResponse = (retryAfterSeconds: number) =>
  NextResponse.json(
    { success: false, error: "Muitas tentativas. Tente novamente em instantes." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );

const getClientAddress = (request: NextRequest) => {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip") ?? "unknown";
};

const AUTH_RATE_LIMITS = {
  "/api/auth/login": { limit: 5, windowMs: 60_000 },
  "/api/auth/register": { limit: 3, windowMs: 60_000 },
} as const;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const authRateLimit = AUTH_RATE_LIMITS[pathname as keyof typeof AUTH_RATE_LIMITS];
  if (authRateLimit && request.method === "POST") {
    const result = checkRateLimit({
      key: getRateLimitKey(pathname, getClientAddress(request)),
      limit: authRateLimit.limit,
      windowMs: authRateLimit.windowMs,
    });

    if (!result.allowed) {
      return rateLimitApiResponse(result.retryAfterSeconds);
    }
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const tokenPayload = cookieValue ? await verifySessionToken(cookieValue) : null;

  if (!tokenPayload) {
    if (pathname.startsWith("/api/")) {
      return unauthorizedApiResponse();
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/api/") && isMutationMethod(request.method)) {
    const isValidCsrfToken = await hasValidCsrfToken(request);

    if (!isValidCsrfToken) {
      return forbiddenApiResponse();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
