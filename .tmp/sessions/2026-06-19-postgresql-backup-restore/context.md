# Task Context: PostgreSQL Backup/Restore

Session ID: 2026-06-19-postgresql-backup-restore
Created: 2026-06-19T00:00:00-03:00
Status: in_progress

## Current Request
vamos seguir para a task Subtask 34 — PostgreSQL Backup/Restore.

## Context Files (Standards to Follow)
- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/test-coverage.md`
- `.opencode/context/core/standards/security-patterns.md`
- `.opencode/context/core/standards/documentation.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/decisions-log.md`
- `.opencode/context/project-intelligence/living-notes.md`

## Reference Files (Source Material to Look At)
- `.tmp/tasks/multiuser-security/task.json`
- `.tmp/tasks/multiuser-security/subtask_34.json`
- `.tmp/tasks/multiuser-security/subtask_35.json`
- `docker-compose.yml`
- `docker-compose.test.yml`
- `.gitignore`
- `.env.example`
- `package.json`

## External Docs Fetched
- `.tmp/external-context/postgresql/pg-dump-restore-docker.md`: recommends `pg_dump -Fc`, `docker compose exec -T`, `pg_restore --clean --if-exists --no-owner --no-privileges --exit-on-error --single-transaction`, libpq env handling, and safety flags.
- `.tmp/external-context/age/shell-scripting.md`: stream encryption/decryption, recipient files, atomic writes, cleanup traps.
- `.tmp/external-context/gpg/shell-scripting.md`: batch mode, passphrase fd, loopback pinentry, stream encryption/decryption.

## Components
- PostgreSQL backup shell script using Docker Compose and `pg_dump`.
- PostgreSQL restore shell script using Docker Compose and `pg_restore`.
- npm script aliases for backup and restore.
- Environment documentation for backup output and optional encryption.
- Gitignore protection for backup artifacts.

## Constraints
- Backups must not be committed; write under `backups/` by default or an operator-provided path.
- Do not log passwords, connection strings, or encryption keys.
- Restore must validate backup path and require explicit confirmation unless forced.
- Prefer PostgreSQL custom dump format (`-Fc`) for reliable restore.
- Encryption should be optional and operationally documented without adding package dependencies.

## Exit Criteria
- [ ] Backup script produces a PostgreSQL dump from Docker environment.
- [ ] Restore script restores a dump into PostgreSQL safely.
- [ ] Backup output path is gitignored.
- [ ] Backup encryption or secure storage procedure is documented.
- [ ] npm scripts expose backup and restore commands.
