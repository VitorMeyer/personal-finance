# Task Context: SQLite to PostgreSQL Migration

Session ID: 2026-06-19-sqlite-to-postgres
Created: 2026-06-19T00:00:00-03:00
Status: in_progress

## Current Request
O usuário quer iniciar as tarefas de migração do SQLite para PostgreSQL, gerar as tarefas e executar a implementação.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/standards/test-coverage.md
- .opencode/context/core/workflows/task-delegation-basics.md
- .opencode/context/core/workflows/component-planning.md
- .opencode/context/project-intelligence/technical-domain.md
- .opencode/context/project-intelligence/decisions-log.md
- .opencode/context/project-intelligence/auth-patterns.md
- .opencode/context/project-intelligence/living-notes.md

## Reference Files (Source Material to Look At)
- package.json
- drizzle.config.ts
- lib/db/schema.ts
- lib/db/client.ts
- lib/db/data-access.ts
- lib/auth/session.ts
- lib/auth/users.ts
- lib/audit.ts
- app/api/**/route.ts
- app/**/page.tsx
- drizzle/
- tests/
- graphify-out/GRAPH_REPORT.md

## External Docs Fetched
- .tmp/external-context/drizzle-orm/setup-installation.md — Drizzle setup/config for PostgreSQL.
- .tmp/external-context/drizzle-orm/schema-definitions.md — pgTable and PostgreSQL schema patterns.
- .tmp/external-context/drizzle-orm/migrations.md — generate/migrate workflow.
- .tmp/external-context/drizzle-orm/query-patterns.md — async query, filters, transactions, upserts.
- .tmp/external-context/drizzle-orm/testing-notes.md — PostgreSQL integration testing notes.
- .tmp/external-context/postgresql-docker-local-dev/docker-compose-setup.md — Docker Compose local PostgreSQL setup.
- .tmp/external-context/postgresql-docker-local-dev/node-typescript-connection.md — Node/TypeScript connection patterns.
- .tmp/external-context/postgresql-docker-local-dev/migrations.md — local migration workflow.
- .tmp/external-context/postgresql-docker-local-dev/test-database-setup.md — separate test DB strategy.
- .tmp/external-context/postgresql-docker-local-dev/operational-gotchas.md — common Postgres/Docker issues.

## Components
- Architecture decisions — finalize driver, Docker, test DB, and migration boundaries.
- Infrastructure — Docker Compose, environment variables, local Postgres service.
- Dependencies/config — replace SQLite/SQLCipher packages/config with PostgreSQL/Drizzle config.
- Schema/migrations — migrate `sqliteTable` schema to `pgTable`, preserve user scoping and indexes.
- DB client — replace better-sqlite3 client with async PostgreSQL connection.
- Auth/session/audit — convert persistence calls to async while preserving security semantics.
- Data access/callers — convert user-scoped data layer and all callers from sync to async.
- Seed/migrations/data migration — update scripts and optional SQLite export/import path.
- Tests — update test infrastructure and DB-touching tests for PostgreSQL.
- Backup/restore — add pg_dump/pg_restore procedures.
- Final validation — Docker, lint, typecheck/build, tests, graph update.

## Constraints
- Keep TypeScript strict and avoid `any`.
- Use Drizzle query builder, not raw SQL, except operational scripts where justified.
- Preserve `user_id` scoping and ownership guards for all protected data.
- Convert sync SQLite calls to async PostgreSQL incrementally and update callers in lockstep.
- Preserve existing auth/session behavior and httpOnly JWT cookie model.
- Do not put DB access in Edge middleware.
- Stop on build/test failures; report before fixing.
- After code modifications, run `graphify update .`.

## Exit Criteria
- [ ] Task breakdown created under `.tmp/tasks/sqlite-to-postgres/`.
- [ ] Docker PostgreSQL infrastructure is defined and documented.
- [ ] Drizzle config and dependencies target PostgreSQL.
- [ ] Schema and migrations are PostgreSQL-compatible.
- [ ] DB client uses PostgreSQL and async access.
- [ ] Auth/session/audit/data-access/callers are async and type-safe.
- [ ] Test infrastructure runs against PostgreSQL or documented test DB strategy.
- [ ] Backup/restore procedures exist.
- [ ] Lint/build/tests pass or any failure is reported with approval requested before fixes.
- [ ] Graphify is updated after modifications.
