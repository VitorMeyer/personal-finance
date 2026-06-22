import assert from "node:assert/strict";
import test from "node:test";

import { checkRateLimit, getRateLimitKey, resetRateLimitStore } from "./rate-limit.ts";

test.beforeEach(() => {
  resetRateLimitStore();
});

test("6th login request within a minute is blocked", () => {
  const now = 1_000;
  const key = getRateLimitKey("/api/auth/login", "127.0.0.1");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = checkRateLimit({ key, limit: 5, windowMs: 60_000 }, now);
    assert.equal(result.allowed, true);
  }

  const blocked = checkRateLimit({ key, limit: 5, windowMs: 60_000 }, now);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds >= 1);
});

test("4th register request within a minute is blocked", () => {
  const now = 2_000;
  const key = getRateLimitKey("/api/auth/register", "127.0.0.1");

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = checkRateLimit({ key, limit: 3, windowMs: 60_000 }, now);
    assert.equal(result.allowed, true);
  }

  const blocked = checkRateLimit({ key, limit: 3, windowMs: 60_000 }, now);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds >= 1);
});

test("request after the window expires succeeds", () => {
  const key = getRateLimitKey("/api/auth/login", "127.0.0.1");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    checkRateLimit({ key, limit: 5, windowMs: 60_000 }, 3_000);
  }

  const afterWindow = checkRateLimit({ key, limit: 5, windowMs: 60_000 }, 64_000);
  assert.equal(afterWindow.allowed, true);
  assert.equal(afterWindow.remaining, 4);
});

test("retry-after is returned for blocked requests", () => {
  const now = 4_000;
  const key = getRateLimitKey("/api/auth/register", "127.0.0.1");

  for (let attempt = 0; attempt < 3; attempt += 1) {
    checkRateLimit({ key, limit: 3, windowMs: 60_000 }, now);
  }

  const blocked = checkRateLimit({ key, limit: 3, windowMs: 60_000 }, now + 250);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
});
