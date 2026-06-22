import assert from "node:assert/strict";
import test from "node:test";

import { getDatabaseUrlError } from "./client.ts";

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
