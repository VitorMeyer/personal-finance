# Task Context: SQLite to PostgreSQL Migration

Session ID: 2026-06-19-sqlite-to-postgres-migration
Created: 2026-06-19T20:43:40Z
Status: in_progress

## Current Request
Retomar as tarefas de migração de SQLite para PostgreSQL.

## Context Files (Standards to Follow)
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/decisions-log.md`
- `.opencode/context/project-intelligence/living-notes.md`
- `.opencode/context/project-intelligence/auth-patterns.md`
- `.opencode/context/project-intelligence/business-tech-bridge.md`
- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/test-coverage.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/core/workflows/feature-breakdown.md`
- `.opencode/context/core/workflows/code-review.md`

## Reference Files (Source Material to Look At)
- `graphify-out/GRAPH_REPORT.md`
- `package.json`
- `drizzle.config.ts`
- `next.config.ts`
- `tsconfig.json`
- `lib/db/schema.ts`
- `lib/db/client.ts`
- `lib/db/data-access.ts`
- `lib/auth/middleware.ts`
- `lib/auth/server-user.ts`
- `lib/auth/session.ts`
- `lib/auth/users.ts`
- `lib/audit.ts`
- `lib/auth/test-utils.ts`
- `drizzle/`
- `scripts/setup-sqlcipher.sh`

## External Docs Fetched
- Drizzle PostgreSQL setup, migrations, Docker setup, PostgreSQL column types, SQLite-to-PostgreSQL migration guidance fetched into `.tmp/external-context/drizzle-orm/`.
- Summary: install `drizzle-orm pg dotenv`, dev deps `drizzle-kit @types/pg`; use `dialect: "postgresql"` and `DATABASE_URL`; generate/migrate via `drizzle-kit`; convert sync SQLite calls to async PostgreSQL calls; map booleans/json/timestamps/identity columns carefully.

## Components
- Docker/PostgreSQL infrastructure
- Drizzle PostgreSQL dependencies and config
- PostgreSQL schema migration
- PostgreSQL DB client
- Async auth/session/audit persistence
- Async data-access and callers
- Seed/migration/data migration scripts
- PostgreSQL test infrastructure
- Backup/restore procedures
- Final validation

## Constraints
- Follow TypeScript strict mode and existing Next.js App Router patterns.
- Preserve user-scoped data isolation in every query.
- Do not log `DATABASE_URL` or secrets.
- Keep auth/session model initially; do not introduce Supabase Auth/RLS in same migration.
- Convert database access incrementally from synchronous SQLite to async PostgreSQL.
- Validate after each implementation step; stop on failures and request approval before fixes.
- Update graph with `graphify update .` after code changes.

## Exit Criteria
- [ ] Current PostgreSQL migration status mapped against subtasks 25-35.
- [ ] Next executable subtask identified with files and verification command.
- [ ] User approves execution of next implementation step.
