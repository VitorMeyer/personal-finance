import assert from "node:assert/strict";
import test from "node:test";
import { eq } from "drizzle-orm";

import { setupAuthTestEnv } from "./test-utils.ts";

const { cleanup, ready } = setupAuthTestEnv("session");
test.after(cleanup);

test("createSession and validateSession return the authenticated user", async () => {
  await ready;

  // Arrange
  const { hashPassword } = await import("./password.ts");
  const { createUser } = await import("./users.ts");
  const { createSession, validateSession } = await import("./session.ts");
  const user = await createUser({
    email: "session@example.com",
    passwordHash: await hashPassword("senha-segura-123"),
  });

  // Act
  const session = await createSession(user.id);
  const currentUser = await validateSession(session.cookieValue);

  // Assert
  assert.equal(currentUser?.id, user.id);
  assert.equal(currentUser?.email, user.email);
});

test("destroySession invalidates an existing session", async () => {
  await ready;

  // Arrange
  const { hashPassword } = await import("./password.ts");
  const { createUser } = await import("./users.ts");
  const { createSession, destroySession, validateSession } = await import("./session.ts");
  const user = await createUser({
    email: "destroy-session@example.com",
    passwordHash: await hashPassword("senha-segura-123"),
  });
  const session = await createSession(user.id);

  // Act
  await destroySession(session.cookieValue);
  const currentUser = await validateSession(session.cookieValue);

  // Assert
  assert.equal(currentUser, null);
});

test("validateSession rejects and cleans up expired sessions", async () => {
  await ready;

  // Arrange
  const { hashPassword } = await import("./password.ts");
  const { db } = await import("../db/client.ts");
  const { sessions } = await import("../db/schema.ts");
  const { createUser } = await import("./users.ts");
  const { createSession, validateSession } = await import("./session.ts");
  const user = await createUser({
    email: "expired-session@example.com",
    passwordHash: await hashPassword("senha-segura-123"),
  });
  const session = await createSession(user.id);
  await db.update(sessions)
    .set({ expiresAt: new Date(Date.now() - 1000).toISOString() })
    .where(eq(sessions.id, session.session.id));

  // Act
  const currentUser = await validateSession(session.cookieValue);
  const [row] = await db.select().from(sessions).where(eq(sessions.id, session.session.id)).limit(1);

  // Assert
  assert.equal(currentUser, null);
  assert.equal(row, undefined);
});
