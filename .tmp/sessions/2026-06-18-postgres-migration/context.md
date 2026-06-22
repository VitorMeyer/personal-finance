# Task Context: PostgreSQL Migration

Session ID: 2026-06-18-postgres-migration
Created: 2026-06-18T12:00:00Z
Status: in_progress

## Current Request
Usuário pediu: "Quero que comece a executar a migração para postgress" e aprovou seguir após a proposta.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/workflows/component-planning.md
- .opencode/context/core/workflows/external-libraries-faq.md
- .opencode/context/core/workflows/external-libraries-scenarios.md
- .opencode/context/project-intelligence/technical-domain.md
- AGENTS.md
- graphify-out/GRAPH_REPORT.md

## Reference Files (Source Material to Look At)
- package.json
- package-lock.json
- drizzle.config.ts
- next.config.ts
- .env.example
- lib/env.ts
- lib/db/schema.ts
- lib/db/client.ts
- lib/db/data-access.ts
- lib/db/converters.ts
- lib/db/seed.ts
- lib/db/migrate.ts
- lib/db/migrate-legacy-admin.ts
- lib/audit.ts
- types/finance.ts
- drizzle/0001_create_users_sessions.sql
- drizzle/0002_add_user_id_to_tables.sql

## External Docs Fetched
- .tmp/external-context/drizzle-orm/sqlite-to-postgresql-migration.md
  - Official Drizzle ORM guidance for PostgreSQL `pgTable` schema, `drizzle.config.ts` with `dialect: "postgresql"`, `drizzle-orm/postgres-js` + `postgres`, migration commands, and sync SQLite to async PostgreSQL pitfalls.
- No install/setup scripts were found under `scripts/install/`, `scripts/setup/`, or `bin/install*`.

## Components
1. Dependency and configuration migration
2. Drizzle PostgreSQL schema conversion
3. PostgreSQL database client and environment validation
4. Async migration of data-access, auth/audit/database scripts and callers
5. SQLite-to-PostgreSQL data migration strategy/scripts
6. Validation and graph update

## Constraints
- Follow code-quality standards: modular, functional, typed, small functions, explicit boundaries, minimal side effects.
- Preserve domain types initially: string IDs, ISO date strings, integer cents, user-scoped indexes.
- Keep current auth/session model; do not introduce Supabase Auth/RLS or unrelated auth architecture changes.
- Use `DATABASE_URL` for PostgreSQL and never log connection strings.
- Convert synchronous Drizzle calls (`.get()`, `.all()`, `.run()`) to async `await` patterns.
- Use Drizzle query builder rather than raw SQL except in migration/backup scripts where needed.
- Stop and report before fixing any validation failure.
- After modifying code, run `graphify update .` before final handoff.

## Exit Criteria
- [ ] PostgreSQL dependencies and configs are in place.
- [ ] Drizzle schema uses PostgreSQL dialect while preserving current domain model.
- [ ] Database client connects via PostgreSQL `DATABASE_URL` with appropriate singleton/pooling behavior.
- [ ] Data access and affected callers are async and type-safe.
- [ ] Migration/seed scripts are updated or replaced for PostgreSQL.
- [ ] Lint/typecheck/tests/build validations pass, or failures are reported with proposed fixes.
- [ ] Graphify knowledge graph is updated after code changes.
