# Task Context: PostgreSQL Migration Tasks 03-05

Session ID: 2026-06-18-postgresql-tasks-03-05
Created: 2026-06-18T00:00:00Z
Status: in_progress

## Current Request
Continuar a migração após o erro esperado `Cannot find module 'better-sqlite3'`, executando incrementalmente:
1. Task 03: `drizzle.config.ts` para PostgreSQL
2. Task 04: converter `lib/db/schema.ts`
3. Task 05: substituir `lib/db/client.ts` por client PostgreSQL async

## Context Files (Standards to Follow)
- `.opencode/context/project-intelligence/decisions-log.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/living-notes.md`
- `.opencode/context/project-intelligence/auth-patterns.md`
- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/test-coverage.md`
- `.opencode/context/core/workflows/feature-breakdown.md`

## Reference Files (Source Material to Look At)
- `drizzle.config.ts`
- `lib/db/schema.ts`
- `lib/db/client.ts`
- `package.json`
- `next.config.ts`

## External Docs Fetched
- `.tmp/external-context/drizzle/drizzle-config-postgresql.md`
- `.tmp/external-context/drizzle/pg-core-column-types.md`
- `.tmp/external-context/drizzle/client-setup-postgresql.md`

## Components
- Drizzle Kit PostgreSQL config using `DATABASE_URL`
- Drizzle schema migration from `sqlite-core` to `pg-core`
- PostgreSQL Drizzle client using the existing `postgres` package

## Constraints
- Preserve string IDs, ISO date strings, integer cents, and user-scoped indexes initially.
- Do not log `DATABASE_URL`.
- Convert synchronous DB access to async in later tasks; Tasks 03-05 only unblock schema/client foundation.
- Keep local imports with `.ts` extension where already needed by Node test runner.

## Exit Criteria
- [ ] `drizzle.config.ts` uses PostgreSQL dialect and `DATABASE_URL`.
- [ ] `lib/db/schema.ts` uses `drizzle-orm/pg-core` and preserves table/index names.
- [ ] `lib/db/client.ts` no longer imports `better-sqlite3`.
- [ ] Typecheck is run after Tasks 03-05 and the first remaining failure is reported without auto-fixing.
