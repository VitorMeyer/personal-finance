import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server.js";

import { setupAuthTestEnv } from "./test-utils.ts";

const { cleanup, ready } = setupAuthTestEnv("audit");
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

test("login and logout create audit entries without secrets", async () => {
  await ready;

  const { getAuditLogs } = await import("../audit.ts");
  const register = await import("../../app/api/auth/register/route.ts");
  const login = await import("../../app/api/auth/login/route.ts");
  const logout = await import("../../app/api/auth/logout/route.ts");
  const { SESSION_COOKIE_NAME } = await import("./constants.ts");

  const email = "audit-flow@example.com";
  const password = "senha-segura-123";

  const registerResponse = await register.POST(jsonRequest("http://localhost/api/auth/register", { email, password }));
  const registeredUser = (await registerResponse.json()).data.user;

  const loginResponse = await login.POST(jsonRequest("http://localhost/api/auth/login", { email, password }));
  const cookie = loginResponse.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(cookie, SESSION_COOKIE_NAME);
  assert.ok(sessionCookie);

  await logout.POST(new NextRequest("http://localhost/api/auth/logout", { method: "POST", headers: { cookie } }));

  const logs = await getAuditLogs(registeredUser.id, 20);
  const actions = logs.map((entry) => entry.action);

  assert.ok(actions.includes("REGISTER"));
  assert.ok(actions.includes("LOGIN"));
  assert.ok(actions.includes("LOGOUT"));
  assert.ok(actions.includes("SESSION_CREATED"));
  assert.ok(actions.includes("SESSION_DESTROYED"));

  for (const entry of logs) {
    assert.ok(!entry.details?.includes(password));
  }
});

test("data mutation creates audit entry", async () => {
  await ready;

  const { getAuditLogs } = await import("../audit.ts");
  const { createAccount } = await import("../db/data-access.ts");
  const register = await import("../../app/api/auth/register/route.ts");

  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", {
      email: "audit-mutation@example.com",
      password: "senha-segura-123",
      name: "Mutation User",
    }),
  );
  const user = (await response.json()).data.user;

  const account = await createAccount(user.id, {
    name: "Conta auditada",
    type: "checking",
    context: "personal",
    balance: 0,
  });

  const logs = await getAuditLogs(user.id, 10);
  const createAccountLog = logs.find(
    (entry) => entry.action === "CREATE" && entry.resourceType === "account" && entry.resourceId === account.id,
  );

  assert.ok(createAccountLog);
});
