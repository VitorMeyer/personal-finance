import assert from "node:assert/strict";
import test from "node:test";

import { accounts, users } from "./schema.ts";
import { getDatabaseUrlError, withDatabaseTransaction, db, closeDatabaseConnection } from "./client.ts";
import { setupAuthTestEnv } from "../auth/test-utils.ts";

const transactionEnv = setupAuthTestEnv("db-client-transaction");

test.after(async () => {
  await transactionEnv.cleanup();
  await closeDatabaseConnection();
});

test("db client explains Docker-only hostnames during local development", () => {
  const error = getDatabaseUrlError(
    "postgresql://postgres:postgres@postgres-test:5432/personal_finance_test",
    "development",
  );

  assert.match(error ?? "", /DATABASE_URL uses host "postgres-test".*use localhost with the exposed port/);
});

test("db client allows Docker-only hostnames in production", () => {
  const error = getDatabaseUrlError(
    "postgresql://postgres:postgres@postgres:5432/personal_finance",
    "production",
  );

  assert.equal(error, null);
});

test("withDatabaseTransaction rolls back writes when callback fails", async () => {
  await transactionEnv.ready;

  await assert.rejects(
    withDatabaseTransaction(async () => {
      await db.insert(users).values({
        id: "user-rollback",
        email: "rollback@example.com",
        passwordHash: "hash",
        name: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      await db.insert(accounts).values({
        id: "acc-rollback",
        userId: "user-rollback",
        name: "Rollback",
        type: "checking",
        context: "personal",
        balance: 0,
        currency: "BRL",
        isActive: true,
      });
      throw new Error("force rollback");
    }),
  );

  const rows = await db.select().from(accounts);
  assert.equal(rows.some((row) => row.id === "acc-rollback"), false);
});
