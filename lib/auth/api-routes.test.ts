import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server.js";

import { middleware } from "../../middleware.ts";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from "./constants.ts";
import { setupAuthTestEnv } from "./test-utils.ts";

const { cleanup } = setupAuthTestEnv("api-routes");
test.after(cleanup);

const jsonRequest = (url: string, body: unknown, cookie?: string) =>
  new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

const getCookieValue = (setCookieHeader: string, name: string) => {
  const match = setCookieHeader.match(new RegExp(`${name}=([^;]+)`));
  return match?.[1] ?? null;
};

test("register creates a user and returns an httpOnly session cookie", async () => {
  // Arrange
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const request = jsonRequest("http://localhost/api/auth/register", {
    email: "register@example.com",
    password: "senha-segura-123",
    name: "Register User",
  });

  // Act
  const response = await POST(request);
  const body = await response.json();
  const setCookie = response.headers.get("set-cookie") ?? "";

  // Assert
  assert.equal(response.status, 201);
  assert.equal(body.success, true);
  assert.equal(body.data.user.email, "register@example.com");
  assert.equal("passwordHash" in body.data.user, false);
  assert.match(setCookie, /finance_session=/);
  assert.match(setCookie, /finance_csrf=/);
  assert.match(setCookie.toLowerCase(), /httponly/);
});

test("register returns conflict for duplicate email", async () => {
  // Arrange
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const payload = { email: "duplicate@example.com", password: "senha-segura-123" };
  await POST(jsonRequest("http://localhost/api/auth/register", payload));

  // Act
  const response = await POST(jsonRequest("http://localhost/api/auth/register", payload));
  const body = await response.json();

  // Assert
  assert.equal(response.status, 409);
  assert.equal(body.success, false);
});

test("login succeeds for valid credentials and fails for invalid credentials", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const login = await import("../../app/api/auth/login/route.ts");
  const email = "login@example.com";
  await register.POST(jsonRequest("http://localhost/api/auth/register", { email, password: "senha-segura-123" }));

  // Act
  const validResponse = await login.POST(jsonRequest("http://localhost/api/auth/login", { email, password: "senha-segura-123" }));
  const invalidResponse = await login.POST(jsonRequest("http://localhost/api/auth/login", { email, password: "senha-errada" }));

  // Assert
  assert.equal(validResponse.status, 200);
  assert.match(validResponse.headers.get("set-cookie") ?? "", /finance_session=/);
  assert.equal(invalidResponse.status, 401);
});

test("me returns current user with a valid session and 401 without a session", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const me = await import("../../app/api/auth/me/route.ts");
  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", { email: "me@example.com", password: "senha-segura-123" }),
  );
  const cookie = response.headers.get("set-cookie") ?? "";

  // Act
  const authenticatedResponse = await me.GET(new NextRequest("http://localhost/api/auth/me", { headers: { cookie } }));
  const unauthenticatedResponse = await me.GET(new NextRequest("http://localhost/api/auth/me"));

  // Assert
  assert.equal(authenticatedResponse.status, 200);
  assert.equal((await authenticatedResponse.json()).data.user.email, "me@example.com");
  assert.equal(unauthenticatedResponse.status, 401);
});

test("logout clears the session cookie", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const logout = await import("../../app/api/auth/logout/route.ts");
  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", { email: "logout@example.com", password: "senha-segura-123" }),
  );
  const cookie = response.headers.get("set-cookie") ?? "";

  // Act
  const logoutResponse = await logout.POST(new NextRequest("http://localhost/api/auth/logout", { method: "POST", headers: { cookie } }));

  // Assert
  assert.equal(logoutResponse.status, 200);
  assert.match(logoutResponse.headers.get("set-cookie") ?? "", /Max-Age=0/);
  assert.match(logoutResponse.headers.get("set-cookie") ?? "", /finance_csrf=/);
});

test("logout invalidates the session for subsequent authenticated requests", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const logout = await import("../../app/api/auth/logout/route.ts");
  const me = await import("../../app/api/auth/me/route.ts");
  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", { email: "logout-session@example.com", password: "senha-segura-123" }),
  );
  const cookie = response.headers.get("set-cookie") ?? "";

  // Act
  await logout.POST(new NextRequest("http://localhost/api/auth/logout", { method: "POST", headers: { cookie } }));
  const meResponse = await me.GET(new NextRequest("http://localhost/api/auth/me", { headers: { cookie } }));

  // Assert
  assert.equal(meResponse.status, 401);
});

test("middleware protects logout with CSRF validation", async () => {
  // Arrange
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(
    jsonRequest("http://localhost/api/auth/register", { email: "logout-csrf@example.com", password: "senha-segura-123" }),
  );
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);
  const csrfCookie = getCookieValue(setCookie, CSRF_COOKIE_NAME);

  assert.ok(sessionCookie);
  assert.ok(csrfCookie);

  // Act
  const blockedResponse = await middleware(
    new NextRequest("http://localhost/api/auth/logout", {
      method: "POST",
      headers: { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    }),
  );

  const allowedResponse = await middleware(
    new NextRequest("http://localhost/api/auth/logout", {
      method: "POST",
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}; ${CSRF_COOKIE_NAME}=${csrfCookie}`,
        [CSRF_HEADER_NAME]: csrfCookie,
      },
    }),
  );

  // Assert
  assert.equal(blockedResponse.status, 403);
  assert.deepEqual(await blockedResponse.json(), { success: false, error: "Token CSRF inválido" });
  assert.equal(allowedResponse.status, 200);
});

test("middleware blocks mutation APIs without CSRF token and allows valid requests", async () => {
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(
    jsonRequest("http://localhost/api/auth/register", { email: "csrf@example.com", password: "senha-segura-123" }),
  );
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);
  const csrfCookie = getCookieValue(setCookie, CSRF_COOKIE_NAME);

  assert.ok(sessionCookie);
  assert.ok(csrfCookie);

  const blockedResponse = await middleware(
    new NextRequest("http://localhost/api/accounts", {
      method: "POST",
      headers: { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    }),
  );

  assert.equal(blockedResponse.status, 403);
  assert.deepEqual(await blockedResponse.json(), { success: false, error: "Token CSRF inválido" });

  const allowedResponse = await middleware(
    new NextRequest("http://localhost/api/accounts", {
      method: "POST",
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}; ${CSRF_COOKIE_NAME}=${csrfCookie}`,
        [CSRF_HEADER_NAME]: csrfCookie,
      },
    }),
  );

  assert.equal(allowedResponse.status, 200);
});

test("middleware keeps GET APIs free of CSRF validation", async () => {
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(
    jsonRequest("http://localhost/api/auth/register", { email: "csrf-get@example.com", password: "senha-segura-123" }),
  );
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);

  assert.ok(sessionCookie);

  const nextResponse = await middleware(
    new NextRequest("http://localhost/api/auth/me", {
      method: "GET",
      headers: { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    }),
  );

  assert.equal(nextResponse.status, 200);
});
