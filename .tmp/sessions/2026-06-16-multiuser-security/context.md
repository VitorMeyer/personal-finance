# Task Context: Multiuser Security and Encryption

Session ID: 2026-06-16-multiuser-security
Created: 2026-06-16T00:00:00-03:00
Status: in_progress

## Current Request

User approved generating implementation tasks for making the personalFinance app multiuser with security and encryption across frontend and backend.

Original flow:
- User asked for a plan to add security and encryption to the app, frontend and backend.
- ContextScout produced a plan identifying missing auth, authorization, DB encryption, security headers, CSRF, rate limiting, input sanitization, secure IDs, audit logs, and backup concerns.
- User clarified: “Quero que o app seja multiuser faça essa alteração”.
- ContextScout produced a multiuser plan.
- User now requested: “Gere as tarefas para isso @TaskManager”.

## Decisions to Use for Task Breakdown

Use these defaults unless task execution later receives contrary instructions:

1. Auth model: email + password.
2. Session strategy: session record in SQLite + httpOnly cookie.
3. Security decision already documented in project context: JWT/httpOnly cookie and protected routes by default. Reconcile this with session table by planning an implementation decision task: either signed JWT cookie backed by DB session, or opaque session ID cookie. Do not silently contradict `decisions-log.md`.
4. Multiuser data model: every user-owned entity must be scoped by `user_id`.
5. Categories/tags: support global/default + user-owned custom records if existing domain allows; otherwise user-owned only, with explicit migration task.
6. Existing data migration: create an initial admin/local user and assign all legacy rows to it.
7. Rate limit: in-memory for MVP; leave Redis/Upstash as future hardening.
8. Database encryption: plan as hardening phase after multiuser auth/authorization is complete.

## Context Files (Standards to Follow)

- `.opencode/context/core/workflows/task-delegation-basics.md`
- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/test-coverage.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/decisions-log.md`

## Required Standards Summary

### Code Quality

- Prefer modular, functional, maintainable code.
- Small focused functions, explicit inputs/outputs, dependency injection where useful.
- Validate at boundaries.
- Avoid god modules and global hidden dependencies.
- Keep TypeScript strict and avoid `any`.

### Testing

- Use AAA: Arrange → Act → Assert.
- Test behavior, not implementation details.
- Cover happy path, edge cases, and error cases.
- Critical security/data-isolation paths need high/complete coverage.

### Security

- Never expose sensitive info: passwords, tokens, API keys, stack traces.
- Validate and sanitize input.
- Use env vars for secrets and validate required config.
- Follow least privilege.
- Do not log secrets.
- Use parameterized queries; never concatenate input.

### Project Technical Decisions

- Next.js App Router with TypeScript strict.
- Route handlers under `app/api/**/route.ts`.
- Auth decision recorded: JWT in `httpOnly cookie`, backend emits/validates/renews cookie, routes authenticated by default.
- Exposed routes should use rate limiting and consistent JSON/HTTP error responses.

## Reference Files (Source Material)

Graph map was read first per `AGENTS.md`: `graphify-out/GRAPH_REPORT.md`.

Critical/high priority files identified by ContextScout:

- `lib/db/schema.ts` — Drizzle schema; currently no `user_id` ownership.
- `lib/db/data-access.ts` — CRUD/data layer; currently global data access and ID generation via `Math.random()`.
- `lib/db/client.ts` — SQLite/better-sqlite3 connection; DB path and encryption concerns.
- `lib/db/migrate.ts` — migration mechanism; must support multiuser migration.
- `app/api/accounts/route.ts`, `app/api/accounts/[id]/route.ts`
- `app/api/transactions/route.ts`, `app/api/transactions/[id]/route.ts`
- `app/api/categories/route.ts`, `app/api/categories/[id]/route.ts`
- `app/api/tags/route.ts`, `app/api/tags/[id]/route.ts`
- `app/api/budgets/route.ts`, `app/api/budgets/copy-previous/route.ts`
- `app/api/savings-goals/route.ts`, `app/api/savings-goals/[id]/route.ts`
- `app/api/import/parse/route.ts`, `app/api/import/confirm/route.ts`
- `lib/validations/*.ts` — Zod validation schemas.
- `next.config.ts` — currently needs security headers.
- `DESIGN.md` — design system for login/register/session UX.
- `.gitignore` — sensitive DB/CSV/backups hygiene.

## External Context Fetched

These are live documentation files fetched from external libraries. Downstream agents should reference these instead of re-fetching.

### Next.js
- `.tmp/external-context/next.js/middleware-and-cookies.md` — Proxy/middleware matcher patterns, protected routes, cookies API, httpOnly/SameSite/Secure cookie handling.

### JWT / Session Token
- `.tmp/external-context/jose/jwt-sign-verify.md` — JWT signing/verifying with `jose`, Edge/WebCrypto-compatible patterns.

### Password Hashing
- `.tmp/external-context/argon2/password-hashing.md` — Argon2/Argon2id hash/verify options and tradeoffs.
- `.tmp/external-context/bcrypt/password-hashing.md` — bcrypt hash/compare docs for fallback comparison.

### Database / Migrations
- `.tmp/external-context/drizzle-orm/sqlite-schema-migrations.md` — Drizzle SQLite schema, indexes, foreign keys, migrations.
- `.tmp/external-context/better-sqlite3/api-transactions-pragmas.md` — better-sqlite3 transactions, prepared statements, pragmas, migration-safe usage.

**Subtask 01 Findings**: `.tmp/tasks/multiuser-security/subtask_01_findings.md`

## Technical Map Observed

- Project: personalFinance, Next.js App Router, React, TypeScript, SQLite via better-sqlite3/Drizzle.
- API routes are under `app/api/*`.
- Data access centralized in `lib/db/data-access.ts`.
- Core entities include Account, Transaction, Category, Tag, Budget, SavingsGoal, ImportBatch.
- Current vulnerabilities from ContextScout:
  - No authentication.
  - No authorization / no multiuser data isolation.
  - SQLite DB unencrypted.
  - API routes open.
  - No middleware, CSRF, rate limiting, security headers.
  - `Math.random()` IDs.
  - CSV import accepts raw content and needs user scoping and payload controls.
  - Sensitive backup/CSV files may exist in repo.

## Multiuser Architecture Requirements

### Data model

Add/plan tables:

- `users`: id, email unique, password_hash, name optional, created_at, updated_at.
- `sessions`: id, user_id, token/session id or JWT id, expires_at, created_at, updated_at/revoked_at if useful.

Add `user_id` ownership to user-owned tables:

- `accounts`
- `categories`
- `tags`
- `transactions`
- `monthly_budgets`
- `savings_goals`
- `import_batches`

Inherited/scoped relationships:

- `transaction_tags` should be constrained through transaction/tag ownership.
- `savings_goal_contributions` should be scoped through `savings_goal_id`, or include `user_id` if simpler/safer.

Add indexes for common filtered queries:

- `accounts(user_id, context)`
- `transactions(user_id, date)`
- `transactions(user_id, context, date)`
- `categories(user_id, kind)`
- `tags(user_id, name)`
- `monthly_budgets(user_id, context, year, month)`
- `savings_goals(user_id, context)`
- `import_batches(user_id, imported_at)`

### Backend/auth

- Create `lib/auth/*` or equivalent focused modules.
- Password hashing should use a strong library/algorithm; TaskManager should include ExternalScout/doc lookup task before implementation.
- Provide helpers such as `getCurrentUser`, `requireAuth`, `createSession`, `validateSession`, `destroySession`.
- Protected routes default; explicit public allowlist for login/register/logout/me as appropriate.
- Auth cookies must be httpOnly, secure in production, SameSite Lax or Strict.

### Authorization/data access

- All user-owned data access functions must accept `userId` and filter by it.
- API routes must derive `userId` from authenticated session, not from client payload.
- Do not trust a submitted `user_id`.
- Mutations by id must constrain by both `id` and `user_id`.
- Aggregations/dashboard/budget calculations must filter by `user_id`.
- CSV import parse/confirm must associate batches and created transactions to the current user.

### Frontend

- Add `/login` and `/register` pages.
- Add logout and user identity in app shell/sidebar.
- Redirect unauthenticated users to login.
- Handle expired sessions safely.
- Never expose tokens to client JS.

### Hardening

- Security headers.
- CSRF protection for mutations.
- Rate limiting, especially auth routes.
- Secure error handling.
- Audit logs for sensitive actions.
- DB/data encryption as later phase.
- Backup and sensitive file cleanup.

## Desired TaskManager Output

Create task files under:

- `.tmp/tasks/multiuser-security/task.json`
- `.tmp/tasks/multiuser-security/subtask_01.json`
- `.tmp/tasks/multiuser-security/subtask_02.json`
- ...

Task breakdown should be implementation-ready, atomic, dependency-aware, and verifiable.

Each subtask should include:

- id/title/status/dependencies/parallel flag
- objective
- files to inspect/change
- context_files (standards only)
- reference_files (source material only)
- external_context_needed (if docs should be fetched before coding)
- implementation notes
- acceptance criteria
- validation commands/tests
- risks/rollback notes where relevant

## Recommended Phase Breakdown

### Phase 0 — Discovery and external docs prerequisite

- Confirm current package/dependency landscape.
- Identify auth/hash/session dependencies already installed or needed.
- External docs needed before implementation: Next.js middleware/cookies, chosen password hashing library, JWT/session library if used, Drizzle SQLite migrations/schema changes, better-sqlite3/SQLCipher later.

### Phase 1 — Auth foundation

- Add users/sessions schema and migration.
- Add auth utilities.
- Add auth routes: register, login, logout, me.
- Add env validation for auth secrets.
- Add tests for password/session utilities and auth routes.

### Phase 2 — Route protection

- Add middleware/protected-route helpers.
- Protect API routes and pages with explicit public allowlist.
- Standardize 401/403 JSON responses.

### Phase 3 — Multiuser schema ownership/migration

- Add `user_id` to user-owned tables.
- Create migration assigning legacy rows to initial admin/local user.
- Add indexes and FK constraints.
- Replace insecure ID generation.

### Phase 4 — Data access user scoping

- Refactor data-access functions to accept `userId`.
- Ensure all queries/mutations filter by ownership.
- Refactor dashboard/aggregation/budget/import flows.

### Phase 5 — API route integration

- Update each API route to call `requireAuth()` and pass `user.id`.
- Ensure body cannot override ownership.
- Return 404/403 safely for cross-user object access.

### Phase 6 — Frontend UX

- Login/register pages.
- Logout/user menu/sidebar integration.
- Route redirect/session expired states.
- Forms should not include `user_id`.

### Phase 7 — Security hardening

- Security headers.
- CSRF for mutations.
- Rate limiting.
- Audit log.
- Sensitive file hygiene.

### Phase 8 — Encryption/backups

- DB encryption decision spike.
- Implement encryption or field-level encryption if chosen.
- Secure backups and restore validation.

### Phase 9 — Testing and verification

- Unit/integration/E2E tests for multiuser isolation.
- Migration test.
- Security tests: no cross-user reads/writes, cookie httpOnly, rate limit, CSRF.
- Build/lint/test validation.

## Critical Acceptance Criteria

- Unauthenticated requests cannot access protected pages or APIs.
- User A cannot read, update, delete, import, export, aggregate, or infer User B's data.
- All user-owned queries filter by server-derived `userId`.
- Legacy data is preserved and assigned to an initial user.
- Passwords are hashed; plaintext password is never stored/logged.
- Session cookie is httpOnly and secure in production.
- Tests cover auth utilities, protected APIs, migration, and cross-user isolation.
- No source file or repo artifact exposes DB backups, CSVs with real data, secrets, tokens, or hashes.

## Constraints

- Do not implement app code in TaskManager; create task JSONs only.
- Keep tasks atomic and dependency-aware.
- Mark parallel tasks only when they have no file/dependency conflicts.
- Include ExternalScout/context7 prerequisite tasks where external package docs are required before coding.
- Respect AGENTS.md: graphify is the primary codebase map; `graphify-out/GRAPH_REPORT.md` was read before code exploration.

## Progress

- [x] Context discovered by ContextScout
- [x] User approved TaskManager delegation
- [x] Session initialized
- [x] Tasks created by TaskManager
- [x] Subtasks 01-10 and 12 completed
- [ ] User reviewed generated task plan
