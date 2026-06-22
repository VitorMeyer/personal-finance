---
source: Official PostgreSQL Documentation (v18)
library: postgresql
package: pg_dump / pg_restore / libpq
topic: pg_dump and pg_restore for non-interactive scripts with Docker Compose
fetched: 2026-06-19T00:00:00Z
official_docs:
  - https://www.postgresql.org/docs/current/app-pgdump.html
  - https://www.postgresql.org/docs/current/app-pgrestore.html
  - https://www.postgresql.org/docs/current/libpq-envars.html
---

# pg_dump & pg_restore — Docker Compose Scripting Reference

## Quick Decision: Format Choice

| Format | Flag | Restore with | Selective restore | Parallel dump | Parallel restore | Compressed |
|--------|------|--------------|-------------------|---------------|------------------|------------|
| **Plain** | `-Fp` (default) | `psql` | No | No | No | No (manual pipe) |
| **Custom** | `-Fc` | `pg_restore` | Yes | No | Yes | Yes (default) |
| **Directory** | `-Fd` | `pg_restore` | Yes | Yes | Yes | Yes (gzip default) |
| **Tar** | `-Ft` | `pg_restore` | Partial (no reorder) | No | No | No |

**Recommendation for scripts:** Use `-Fc` (custom) for most cases — single file, compressed, supports selective/parallel restore.

---

## Environment Variables (libpq)

All PostgreSQL client tools (`pg_dump`, `pg_restore`, `psql`) read these via libpq:

| Variable | Purpose | Notes |
|----------|---------|-------|
| `PGHOST` | Server hostname/IP | Default: Unix socket |
| `PGPORT` | Server port | Default: 5432 |
| `PGDATABASE` | Database name | Used by pg_dump as default dbname |
| `PGUSER` | Username | — |
| `PGPASSWORD` | Password | **Security risk** — visible via `ps` on some OS. Prefer `PGPASSFILE` or `~/.pgpass` |
| `PGPASSFILE` | Path to password file | Default: `~/.pgpass` |
| `PGSSLMODE` | SSL mode (`disable`, `prefer`, `require`, `verify-full`) | — |
| `PGCONNECT_TIMEOUT` | Connection timeout (seconds) | Useful for scripts |
| `PGCLIENTENCODING` | Client encoding | — |

**⚠️ PGPASSWORD security:** Official docs explicitly warn: *"Use of this environment variable is not recommended for security reasons, as some operating systems allow non-root users to see process environment variables via ps."* For production, use `~/.pgpass` or Docker secrets.

---

## Docker Compose Patterns

### Running pg_dump FROM container against a service

```bash
# Dump from the postgres service container itself
docker compose exec -T postgres pg_dump -U myuser -d mydb -Fc -f /tmp/dump.custom

# Copy dump out of container
docker compose cp postgres:/tmp/dump.custom ./dump.custom

# One-liner: dump directly to host stdout, pipe to file
docker compose exec -T postgres pg_dump -U myuser -d mydb -Fc > dump.custom
```

### Running pg_dump from HOST against exposed port

```bash
# If postgres port is exposed in docker-compose.yml (e.g., 5432:5432)
PGPASSWORD=mypass pg_dump -h localhost -p 5432 -U myuser -d mydb -Fc -f dump.custom
```

### Using env vars with docker compose exec

```bash
# Pass env vars into the container
docker compose exec -T -e PGPASSWORD=mypass postgres \
  pg_dump -U myuser -d mydb -Fc -f /tmp/dump.custom
```

### Key docker compose flags

- `-T` — Disable pseudo-TTY allocation. **Required** when piping or in scripts (prevents escape codes in output).
- Always use `-T` for non-interactive `exec` calls.

---

## pg_dump — Key Flags for Scripts

```
pg_dump [connection-options] [dump-options] [dbname]
```

### Connection Options
- `-h HOST` — hostname (or PGHOST)
- `-p PORT` — port (or PGPORT)
- `-U USER` — username (or PGUSER)
- `-w` / `--no-password` — never prompt for password (fail if not available via env/file)
- `-W` / `--password` — force password prompt (avoid in scripts)

### Format & Output
- `-Fc` — custom format (single file, compressed, supports pg_restore selectivity)
- `-Fd` — directory format (parallel dump support, one file per table)
- `-Fp` — plain SQL (default, restore with psql)
- `-f FILE` — output file (or directory for `-Fd`)

### Content Selection
- `-a` / `--data-only` — data only, no schema
- `-s` / `--schema-only` — schema only, no data
- `-n SCHEMA` — dump specific schema(s)
- `-t TABLE` — dump specific table(s)
- `-T PATTERN` — exclude table(s)
- `--exclude-table-data=PATTERN` — dump schema but skip data for matching tables

### Restore Behavior (for plain text only)
- `-c` / `--clean` — emit DROP statements before CREATE
- `-C` / `--create` — emit CREATE DATABASE
- `-O` / `--no-owner` — skip ALTER OWNER statements
- `-x` / `--no-acl` — skip GRANT/REVOKE statements
- `--if-exists` — use DROP ... IF EXISTS (combine with `-c`)

### Compression
- `-Z 0..9` — compression level (gzip by default for custom/directory)
- `-Z lz4` — use lz4 compression
- `-Z zstd` — use zstd compression
- `-Z none` — no compression

### Performance
- `-j N` / `--jobs=N` — parallel dump (directory format only, opens N+1 connections)

### Safety
- `--serializable-deferrable` — consistent snapshot without blocking
- `--lock-wait-timeout=TIMEOUT` — fail instead of waiting forever for locks

---

## pg_restore — Key Flags for Scripts

```
pg_restore [connection-options] [restore-options] [filename]
```

### Connection (when restoring directly to DB)
- `-d DBNAME` / `--dbname=DBNAME` — target database (can be connection string)
- `-h HOST`, `-p PORT`, `-U USER`, `-w` — same as pg_dump

### Restore Behavior
- `-c` / `--clean` — DROP objects before recreating
- `-C` / `--create` — create database first
- `-e` / `--exit-on-error` — abort on first error (default: continue)
- `-1` / `--single-transaction` — wrap in BEGIN/COMMIT (atomic, implies `--exit-on-error`)
- `--transaction-size=N` — batch transactions (good middle ground)
- `--if-exists` — use DROP ... IF EXISTS (combine with `-c`)
- `-O` / `--no-owner` — skip ownership commands
- `-x` / `--no-acl` — skip privilege commands
- `-s` / `--schema-only` — schema only
- `-a` / `--data-only` — data only

### Selective Restore
- `-l` — list table of contents
- `-L LISTFILE` — restore only listed items
- `-t TABLE` — restore specific table(s)
- `-n SCHEMA` — restore specific schema(s)
- `--section=pre-data|data|post-data` — restore specific sections

### Performance
- `-j N` — parallel restore (custom/directory only, not with `--single-transaction`)

### Script Output (no direct DB connection)
- `-f FILE` — output SQL script instead of restoring directly
- If `-d` is omitted, pg_restore generates SQL to stdout/file

---

## Shell Script Examples

### Safe backup script (non-interactive)

```bash
#!/usr/bin/env bash
set -euo pipefail

# Configuration
COMPOSE_PROJECT="myproject"
DB_SERVICE="postgres"
DB_USER="myuser"
DB_NAME="mydb"
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DUMP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.custom"

mkdir -p "$BACKUP_DIR"

# Export password (use .pgpass in production instead)
export PGPASSWORD="${DB_PASSWORD:?DB_PASSWORD not set}"

# Dump using custom format
docker compose -p "$COMPOSE_PROJECT" exec -T "$DB_SERVICE" \
  pg_dump -U "$DB_USER" -d "$DB_NAME" \
  -Fc --no-owner --no-privileges \
  > "$DUMP_FILE"

echo "Backup saved to: $DUMP_FILE"
echo "Size: $(du -h "$DUMP_FILE" | cut -f1)"
```

### Safe restore script

```bash
#!/usr/bin/env bash
set -euo pipefail

DUMP_FILE="$1"
COMPOSE_PROJECT="myproject"
DB_SERVICE="postgres"
DB_USER="myuser"
DB_NAME="mydb"

export PGPASSWORD="${DB_PASSWORD:?DB_PASSWORD not set}"

# Option A: Restore to existing DB (drop + recreate objects)
docker compose -p "$COMPOSE_PROJECT" exec -T "$DB_SERVICE" \
  pg_restore -U "$DB_USER" -d "$DB_NAME" \
  --clean --if-exists --no-owner --no-privileges \
  --exit-on-error \
  < "$DUMP_FILE"

# Option B: Recreate DB entirely, then restore
# docker compose -p "$COMPOSE_PROJECT" exec -T "$DB_SERVICE" \
#   dropdb -U "$DB_USER" --if-exists "$DB_NAME"
# docker compose -p "$COMPOSE_PROJECT" exec -T "$DB_SERVICE" \
#   createdb -U "$DB_USER" -O "$DB_USER" "$DB_NAME"
# docker compose -p "$COMPOSE_PROJECT" exec -T "$DB_SERVICE" \
#   pg_restore -U "$DB_USER" -d "$DB_NAME" \
#   --no-owner --no-privileges --exit-on-error \
#   < "$DUMP_FILE"
```

### Parallel dump/restore (directory format)

```bash
# Parallel dump (4 workers)
docker compose exec -T postgres \
  pg_dump -U myuser -d mydb -Fd -j 4 -f /tmp/dumpdir

# Parallel restore (4 workers)
docker compose exec -T postgres \
  pg_restore -U myuser -d mydb -j 4 --clean --if-exists /tmp/dumpdir
```

### Plain text dump (pipe to psql)

```bash
# Dump
docker compose exec -T postgres \
  pg_dump -U myuser -d mydb -Fp --no-owner > dump.sql

# Restore
docker compose exec -T postgres \
  psql -U myuser -d mydb < dump.sql

# Or create DB + restore in one go
docker compose exec -T postgres \
  psql -U myuser -c "DROP DATABASE IF EXISTS mydb; CREATE DATABASE mydb;"
docker compose exec -T postgres \
  psql -U myuser -d mydb < dump.sql
```

### Selective table restore

```bash
# Dump specific tables
docker compose exec -T postgres \
  pg_dump -U myuser -d mydb -Fc -t users -t orders > partial.custom

# Restore only specific table from full dump
docker compose exec -T postgres \
  pg_restore -U myuser -d mydb -t users --data-only < full.custom
```

---

## Safety Considerations

1. **Always use `-T` with `docker compose exec`** in scripts — prevents TTY escape codes in piped output.

2. **`-w` (no-password) in scripts** — avoids interactive prompt. Ensure password is available via `PGPASSWORD`, `~/.pgpass`, or trust auth.

3. **`--exit-on-error` for restore** — default behavior continues on error. Use this flag for strict restores.

4. **`--single-transaction`** — atomic restore (all-or-nothing). Cannot combine with `-j` parallel restore.

5. **`--clean --if-exists`** — safe pattern for re-restore: drops objects only if they exist, no errors on missing objects.

6. **`--no-owner --no-privileges`** — avoid permission errors when restoring as different user (common in Docker).

7. **`~/.pgpass` file format:**
   ```
   hostname:port:database:username:password
   ```
   Must be `chmod 600`. Mount into container or use on host.

8. **Version mismatch** — pg_dump version must be >= server version. Major version mismatch causes refusal.

9. **Template1 contamination** — restore to database created from `template0`, not `template1`:
   ```sql
   CREATE DATABASE mydb WITH TEMPLATE template0;
   ```

10. **Large databases** — custom format (`-Fc`) is compressed by default. Use `-j` with directory format for parallelism.

---

## Common Pitfalls

| Pitfall | Fix |
|---------|-----|
| Password prompt hangs script | Use `-w` + `PGPASSWORD` or `~/.pgpass` |
| Garbled output in pipe | Add `-T` to `docker compose exec` |
| "does not exist" errors on restore | Add `--if-exists` to `--clean` |
| Permission denied on restore | Add `--no-owner --no-privileges` |
| pg_dump version too old | Use matching pg_dump image or upgrade |
| Restore fails silently | Use `--exit-on-error` or `-e` |
| Parallel restore errors | Don't combine `-j` with `--single-transaction` |
| Connection refused | Check PGHOST, port mapping, service health |
| Encoding mismatch | Set `PGCLIENTENCODING` or use `-E` flag |

---

## Official Documentation Links

- **pg_dump**: https://www.postgresql.org/docs/current/app-pgdump.html
- **pg_restore**: https://www.postgresql.org/docs/current/app-pgrestore.html
- **libpq env vars**: https://www.postgresql.org/docs/current/libpq-envars.html
- **Password file (.pgpass)**: https://www.postgresql.org/docs/current/libpq-pgpass.html
- **Backup & Restore chapter**: https://www.postgresql.org/docs/current/backup.html
