# Task Context: Implement Database Encryption

Session ID: 2026-06-18-implement-database-encryption
Created: 2026-06-18T15:50:21Z
Status: completed

## Current Request

Continuar para a Subtask 24: implementar a abordagem de criptografia do banco decidida na Subtask 23. A decisão aprovada é SQLCipher/full-database encryption.

## Context Files (Standards to Follow)

- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/decisions-log.md`
- `.opencode/context/project-intelligence/auth-patterns.md`
- `.opencode/context/project-intelligence/living-notes.md`

## Reference Files (Source Material to Look At)

- `.tmp/tasks/multiuser-security/task.json`
- `.tmp/tasks/multiuser-security/subtask_24.json`
- `.tmp/tasks/multiuser-security/subtask_25.json`
- `.tmp/sessions/2026-06-18-encryption-decision-gate/context.md`
- `lib/db/client.ts`
- `lib/db/schema.ts`
- `lib/db/data-access.ts`
- `drizzle.config.ts`
- `package.json`
- `.env.example`

## External Docs Fetched

- `.tmp/external-context/sqlcipher/sqlcipher-api.md` — `PRAGMA key`, `PRAGMA rekey`, `sqlcipher_export`, integrity/performance pragmas.
- `.tmp/external-context/sqlcipher/sqlcipher-better-sqlite3-integration.md` — better-sqlite3 + SQLCipher verification, caveats, OpenSSL/native requirements.
- `.tmp/external-context/better-sqlite3/custom-amalgamation-build.md` — build-from-source with custom SQLite/SQLCipher amalgamation.
- `.tmp/external-context/drizzle-orm/drizzle-sqlite-better-sqlite3-sqlcipher.md` — Drizzle integration and migration caveats.

## Components

- SQLCipher key application in `lib/db/client.ts`.
- Environment-based key configuration.
- SQLCipher build verification and key-read validation.
- Migration and backup implications for follow-up steps.

## Constraints

- `PRAGMA key` must run immediately after `new Database(dbPath)` and before any other pragma/query.
- Key must come from env var; never hardcode, log, or expose it.
- Existing dev/test flows without encryption should continue unless encryption is explicitly enabled.
- If encryption is configured, fail fast with a generic error when SQLCipher is unavailable or the key is invalid.
- Drizzle Kit direct `migrate`/`push` cannot set `PRAGMA key`; follow-up may require a custom migration script.

## Exit Criteria

- [x] Database encryption can be enabled with env key.
- [x] Key is loaded from environment and never hardcoded.
- [x] Read/write operations continue working with encryption disabled and are ready for SQLCipher-enabled builds.
- [x] Key management procedure documented.
- [x] SQLCipher setup path documented via `npm run db:setup:sqlcipher`.
- [x] Non-SQLCipher builds fail fast when encryption is enabled.
- [x] Positive encrypted DB read/write test run after SQLCipher build setup.
- [x] Wrong-key encrypted DB failure test run after SQLCipher build setup.
- [x] SQLCipher-enabled `better-sqlite3` rebuilt at package-lock version 12.10.0.
- [x] Subtask 24 status updated to completed after SQLCipher build validation.
