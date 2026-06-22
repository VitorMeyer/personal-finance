# Task Context: Encryption Decision Gate

Session ID: 2026-06-18-encryption-decision-gate
Created: 2026-06-18T15:50:21Z
Status: completed

## Current Request

Trabalhar na task "Gate de decisão — Subtask 23": pesquisar e decidir a abordagem de criptografia que define o caminho das subtasks 24-25.

## Context Files (Standards to Follow)

- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/core/workflows/feature-breakdown.md`
- `.opencode/context/project-intelligence/living-notes.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/decisions-log.md`

## Reference Files (Source Material to Look At)

- `.tmp/tasks/multiuser-security/task.json`
- `.tmp/tasks/multiuser-security/subtask_23.json`
- `.tmp/tasks/multiuser-security/subtask_24.json`
- `.tmp/tasks/multiuser-security/subtask_25.json`
- `lib/db/client.ts`
- `lib/db/schema.ts`
- `lib/db/data-access.ts`
- `package.json`

## External Docs Fetched

- `.tmp/external-context/sqlcipher/sqlcipher-api.md` — SQLCipher `PRAGMA key`, `PRAGMA rekey`, `sqlcipher_export`, integrity/performance pragmas.
- `.tmp/external-context/better-sqlite3/compilation.md` — custom SQLite amalgamation/build-from-source path for SQLCipher compatibility.
- `.tmp/external-context/drizzle-orm/sqlite-types.md` — Drizzle SQLite custom types for possible field-level encryption.
- `.tmp/external-context/node-crypto/aes-gcm.md` — AES-256-GCM, IV/auth tag handling, deterministic-vs-randomized encryption trade-offs.

## Components

- Database connection encryption strategy.
- Key management and rotation model.
- Plaintext-to-encrypted database migration path.
- Backup and restore implications.
- Decision record in project intelligence.

## Constraints

- Current stack is Next.js App Router, TypeScript, Drizzle ORM, SQLite via `better-sqlite3`.
- `lib/db/client.ts` centralizes the SQLite connection behind a Proxy-based dynamic singleton.
- Edge Runtime cannot use SQLite or `node:crypto`; encryption must stay in Node/server contexts.
- Secrets must come from environment variables and must never be hardcoded or logged.
- Field-level encryption would require broad data-layer/schema changes and would reduce SQL queryability for encrypted fields.
- SQLCipher requires native/build setup for `better-sqlite3` with SQLCipher-compatible SQLite amalgamation.

## Exit Criteria

- [x] SQLCipher approach researched with pros/cons.
- [x] Field-level encryption approach researched with pros/cons.
- [x] Performance impact assessed for both approaches.
- [x] Key management strategy documented.
- [x] Decision recorded in `decisions-log.md`.
- [x] Implementation plan for the chosen approach documented.
