#!/usr/bin/env bash
set -euo pipefail

POSTGRES_SERVICE="${POSTGRES_SERVICE:-postgres-test}"
BACKUP_DIR="${BACKUP_DIR:-backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEFAULT_BACKUP_FILE="${BACKUP_DIR}/postgres-${TIMESTAMP}.dump"
ENCRYPTION_MODE="plaintext"

if [[ -n "${BACKUP_AGE_RECIPIENT:-}${BACKUP_AGE_RECIPIENT_FILE:-}" ]]; then
  DEFAULT_BACKUP_FILE="${DEFAULT_BACKUP_FILE}.age"
  ENCRYPTION_MODE="age"
elif [[ -n "${BACKUP_ENCRYPTION_KEY:-}" ]]; then
  DEFAULT_BACKUP_FILE="${DEFAULT_BACKUP_FILE}.gpg"
  ENCRYPTION_MODE="gpg"
fi

BACKUP_FILE="${BACKUP_FILE:-$DEFAULT_BACKUP_FILE}"
BACKUP_PARENT="$(dirname "$BACKUP_FILE")"
TMP_FILE=""

cleanup() {
  if [[ -n "$TMP_FILE" && -f "$TMP_FILE" ]]; then
    rm -f "$TMP_FILE"
  fi
}
trap cleanup EXIT

fail() {
  printf 'Backup failed: %s\n' "$1" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "required command not found: $1"
}

require_production_encryption() {
  if [[ "${NODE_ENV:-}" != "production" ]]; then
    return
  fi

  if [[ "$ENCRYPTION_MODE" == "plaintext" ]]; then
    fail "backup encryption is required when NODE_ENV=production; set BACKUP_AGE_RECIPIENT, BACKUP_AGE_RECIPIENT_FILE, or BACKUP_ENCRYPTION_KEY"
  fi
}

validate_backup_extension() {
  case "$ENCRYPTION_MODE" in
    age)
      [[ "$BACKUP_FILE" == *.age ]] || fail "age-encrypted backups must use a .age file extension"
      ;;
    gpg)
      [[ "$BACKUP_FILE" == *.gpg ]] || fail "gpg-encrypted backups must use a .gpg file extension"
      ;;
  esac
}

run_pg_dump() {
  docker compose exec -T "$POSTGRES_SERVICE" sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-privileges --lock-wait-timeout=10000'
}

encrypt_with_age() {
  require_command age

  if [[ -n "${BACKUP_AGE_RECIPIENT_FILE:-}" ]]; then
    [[ -f "$BACKUP_AGE_RECIPIENT_FILE" ]] || fail "BACKUP_AGE_RECIPIENT_FILE does not exist"
    age -R "$BACKUP_AGE_RECIPIENT_FILE" >"$TMP_FILE"
    return
  fi

  [[ -n "${BACKUP_AGE_RECIPIENT:-}" ]] || fail "BACKUP_AGE_RECIPIENT is required for age encryption"
  age -r "$BACKUP_AGE_RECIPIENT" >"$TMP_FILE"
}

encrypt_with_gpg() {
  require_command gpg
  [[ -n "${BACKUP_ENCRYPTION_KEY:-}" ]] || fail "BACKUP_ENCRYPTION_KEY is required for gpg encryption"

  gpg --symmetric --cipher-algo AES256 --batch --yes --pinentry-mode loopback \
    --passphrase-fd 3 --output "$TMP_FILE" 3<<<"$BACKUP_ENCRYPTION_KEY"
}

write_backup() {
  if [[ -n "${BACKUP_AGE_RECIPIENT:-}${BACKUP_AGE_RECIPIENT_FILE:-}" ]]; then
    run_pg_dump | encrypt_with_age
    return
  fi

  if [[ -n "${BACKUP_ENCRYPTION_KEY:-}" ]]; then
    run_pg_dump | encrypt_with_gpg
    return
  fi

  run_pg_dump >"$TMP_FILE"
}

require_production_encryption
validate_backup_extension
require_command docker
mkdir -p "$BACKUP_PARENT"

if [[ -e "$BACKUP_FILE" && "${BACKUP_OVERWRITE:-false}" != "true" ]]; then
  fail "output already exists; set BACKUP_OVERWRITE=true to replace it"
fi

TMP_FILE="$(mktemp "${BACKUP_PARENT}/.pg-backup.XXXXXX")"
chmod 600 "$TMP_FILE"

write_backup
mv "$TMP_FILE" "$BACKUP_FILE"
chmod 600 "$BACKUP_FILE"

printf 'PostgreSQL backup created: %s\n' "$BACKUP_FILE"
