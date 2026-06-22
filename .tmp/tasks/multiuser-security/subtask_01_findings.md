# Subtask 01 Findings: Dependency Audit and External Docs

Status: completed
Date: 2026-06-16
Task: `multiuser-security-01` — Audit Dependencies and Fetch External Documentation

## Dependency Audit

Current auth/security-relevant packages in `package.json` / `package-lock.json`:

| Package | Installed Version | Current Role | Notes |
|---|---:|---|---|
| `next` | `16.2.9` | App Router, route handlers, proxy/middleware, cookies | Next 16 docs now refer to `proxy.ts` for middleware-style interception. |
| `drizzle-orm` | `0.45.2` | ORM/schema for SQLite | Supports SQLite tables, indexes, foreign keys, migrations via drizzle-kit. |
| `drizzle-kit` | `0.31.10` | Schema/migration tooling | Existing scripts include `db:push`, no explicit generate/migrate script yet. |
| `better-sqlite3` | `12.10.0` | SQLite driver | Sync API, supports transactions, pragmas, prepared statements. |
| `zod` | `4.4.3` | Validation | Useful for auth request validation and env validation. |

Packages not currently installed but needed/recommended:

| Package | Purpose | Recommendation |
|---|---|---|
| `jose` | JWT signing/verifying | Recommended for Next.js 16 because it works with WebCrypto/Edge-compatible middleware. |
| `argon2` or `@node-rs/argon2` | Password hashing | Preferred security choice using `argon2id`; validate native dependency compatibility. |
| `bcryptjs` | Password hashing fallback | Pure JS fallback if native Argon2 causes install/CI/deployment friction. |

## External Documentation Fetched

ExternalScout fetched and persisted these docs:

- `.tmp/external-context/next.js/middleware-and-cookies.md` — proxy/middleware matcher patterns, cookies API, httpOnly/SameSite/Secure cookie handling.
- `.tmp/external-context/jose/jwt-sign-verify.md` — JWT sign/verify patterns, Edge/runtime-compatible crypto usage.
- `.tmp/external-context/bcrypt/password-hashing.md` — bcrypt hash/compare, salt rounds, API caveats.
- `.tmp/external-context/argon2/password-hashing.md` — Argon2/Argon2id hash/verify options and operational tradeoffs.
- `.tmp/external-context/drizzle-orm/sqlite-schema-migrations.md` — SQLite schema, indexes, foreign keys, migrations/drizzle-kit patterns.
- `.tmp/external-context/better-sqlite3/api-transactions-pragmas.md` — transactions, prepared statements, pragmas, migration-safe usage.

Sources: Context7 live docs for `/vercel/next.js`, `/panva/jose`, `/kelektiv/node.bcrypt.js`, `/ranisalt/node-argon2`, `/drizzle-team/drizzle-orm`, `/wiselibs/better-sqlite3`.

## Recommended Auth Stack

Recommended MVP stack:

1. **JWT in `httpOnly` cookie using `jose`**
   - Matches existing project decision in `.opencode/context/project-intelligence/decisions-log.md`.
   - Avoids exposing tokens to frontend JavaScript.
   - Works better than `jsonwebtoken` for Next.js middleware/proxy because `jose` is WebCrypto-friendly.

2. **DB-backed session row in SQLite**
   - Reconciles the JWT decision with server-side revocation.
   - JWT should include a `sessionId` claim, not only `userId`.
   - Backend verifies JWT signature and checks session row for existence/expiry/revocation.

3. **Argon2id for password hashing**
   - Prefer `argon2` / `@node-rs/argon2` for memory-hard hashing.
   - Use `bcryptjs` only as a fallback if native dependencies are problematic.

4. **`crypto.randomUUID()` for IDs/session IDs**
   - Built-in, cryptographically secure enough for generated IDs.
   - Avoids another dependency for ID generation.

## Implementation Caveats for Later Subtasks

- Next.js 16 documentation calls middleware-style interception **Proxy** and uses `proxy.ts`; verify whether project conventions or installed version expect `proxy.ts` rather than `middleware.ts` before implementation.
- `cookies()` is async in Next.js 15+, so route/server code should `await cookies()`.
- Cookie attributes for auth should be `httpOnly`, `sameSite`, `secure` in production, and scoped path `/`.
- `jose` HS256 secrets should be encoded with `new TextEncoder().encode(secret)`.
- Keep JWT payload minimal: `sessionId`, `userId`, `iat`, `exp`; do not put financial or sensitive profile data in the token.
- SQLite `foreign_keys = ON` must be set per connection; current `lib/db/client.ts` already does this.
- better-sqlite3 transactions are synchronous; do not place async work inside `db.transaction()`.
- Existing migration code writes DB backups in project root as `finance.db.backup-*`; later hardening must move or ignore backups safely.

## Decisions Recorded for Subsequent Tasks

- Use `jose` rather than `jsonwebtoken`.
- Use JWT cookie backed by a `sessions` table for revocation.
- Prefer Argon2id for password hashing; fallback to `bcryptjs` only if native dependency risk blocks implementation.
- Keep all auth and ownership checks server-derived; never trust `user_id` from the request body.

## Validation

- Dependency versions confirmed from `package.json` and `package-lock.json`.
- External documentation files were returned by ExternalScout and are ready for downstream subtasks.
- Recommendation aligns with the existing decision: “JWT em `httpOnly cookie` e rotas autenticadas por padrão”.
