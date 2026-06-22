#!/usr/bin/env bash
set -euo pipefail

POSTGRES_SERVICE="${POSTGRES_SERVICE:-postgres-test}"
BACKUP_FILE="${BACKUP_FILE:-${1:-}}"

fail() {
  printf 'Restore failed: %s\n' "$1" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "required command not found: $1"
}

confirm_restore() {
  if [[ "${RESTORE_CONFIRM:-false}" == "true" ]]; then
    return
  fi

  printf 'Restore will overwrite data in PostgreSQL service "%s".\n' "$POSTGRES_SERVICE" >&2
  printf 'Set RESTORE_CONFIRM=true to confirm this destructive operation.\n' >&2
  exit 2
}

run_pg_restore() {
  docker compose exec -T "$POSTGRES_SERVICE" sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-privileges --exit-on-error --single-transaction'
}

decrypt_with_age() {
  require_command age
  if [[ -n "${BACKUP_AGE_IDENTITY_FILE:-}" ]]; then
    [[ -f "$BACKUP_AGE_IDENTITY_FILE" ]] || fail "BACKUP_AGE_IDENTITY_FILE does not exist"
    age --decrypt -i "$BACKUP_AGE_IDENTITY_FILE" "$BACKUP_FILE"
    return
  fi

  age --decrypt "$BACKUP_FILE"
}

decrypt_with_gpg() {
  require_command gpg
  [[ -n "${BACKUP_ENCRYPTION_KEY:-}" ]] || fail "BACKUP_ENCRYPTION_KEY is required for gpg restore"

  gpg --decrypt --batch --yes --pinentry-mode loopback --passphrase-fd 3 \
    "$BACKUP_FILE" 3<<<"$BACKUP_ENCRYPTION_KEY"
}

restore_backup() {
  case "$BACKUP_FILE" in
    *.age)
      decrypt_with_age | run_pg_restore
      ;;
    *.gpg)
      decrypt_with_gpg | run_pg_restore
      ;;
    *)
      run_pg_restore <"$BACKUP_FILE"
      ;;
  esac
}

require_command docker
[[ -n "$BACKUP_FILE" ]] || fail "usage: BACKUP_FILE=path npm run db:restore or npm run db:restore -- path"
[[ -f "$BACKUP_FILE" ]] || fail "backup file not found"
[[ -s "$BACKUP_FILE" ]] || fail "backup file is empty"

confirm_restore
restore_backup

printf 'PostgreSQL restore completed from: %s\n' "$BACKUP_FILE"
