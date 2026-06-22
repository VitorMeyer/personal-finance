---
source: GnuPG Official Documentation
library: gpg
package: gnupg
topic: shell-scripting-backup-encryption
fetched: 2026-06-19
official_docs: https://gnupg.org/documentation/
manual: https://gnupg.org/documentation/manuals/gnupg/
---

# GPG — Shell Script Backup Encryption Guide

## Overview

GPG (GnuPG) is the GNU implementation of the OpenPGP standard. Supports public-key and symmetric encryption. More complex than age but widely deployed and feature-rich.

## Key Generation

```bash
# Generate key pair (interactive)
gpg --full-generate-key

# Generate key pair (batch/non-interactive)
cat >keygen.txt <<EOF
%echo Generating key
Key-Type: RSA
Key-Length: 4096
Subkey-Type: RSA
Subkey-Length: 4096
Name-Real: Backup Key
Name-Email: backup@example.com
Expire-Date: 0
%no-protection
%commit
%echo Done
EOF
gpg --batch --gen-key keygen.txt

# List keys
gpg --list-keys
gpg --list-secret-keys

# Export public key
gpg --armor --export backup@example.com > backup.pub

# Export secret key (for backup)
gpg --armor --export-secret-keys backup@example.com > backup.key
```

## Recipient/Key Env Var Patterns

GPG uses `--recipient` (`-r`) for public key encryption:

```bash
# Store recipient in env var
export GPG_RECIPIENT="backup@example.com"

# Encrypt to recipient
gpg --batch --yes --encrypt --recipient "$GPG_RECIPIENT" file

# Multiple recipients
gpg --batch --yes -r alice@example.com -r bob@example.com -e file

# By key ID
export GPG_KEY_ID="0x1234567890ABCDEF"
gpg --batch --yes -r "$GPG_KEY_ID" -e file
```

### Symmetric Encryption (Passphrase via Env/FD)

```bash
# Passphrase via env (INSECURE on multi-user — visible in /proc)
export GPG_PASSPHRASE="my-secret-pass"
echo "data" | gpg --batch --yes --passphrase "$GPG_PASSPHRASE" \
    --symmetric -o file.gpg

# Passphrase via file descriptor (SAFER)
echo "$GPG_PASSPHRASE" | gpg --batch --yes \
    --passphrase-fd 0 --pinentry-mode loopback \
    --symmetric -o file.gpg

# Passphrase via file
gpg --batch --yes --passphrase-file /etc/gpg-passphrase.txt \
    --symmetric -o file.gpg

# From stdin fd 3 (avoids conflicts with data on stdin)
exec 3<<<"$GPG_PASSPHRASE"
gpg --batch --yes --passphrase-fd 3 --pinentry-mode loopback \
    --symmetric -o file.gpg
exec 3>&-
```

## Stream Encryption/Decryption (Piping)

GPG supports stdin/stdout with `--output -`:

```bash
# Encrypt tar stream to recipient
tar cz /data | gpg --batch --yes -r "$GPG_RECIPIENT" -e -o backup.tar.gz.gpg

# Encrypt tar stream to stdout
tar cz /data | gpg --batch --yes -r "$GPG_RECIPIENT" -e > backup.tar.gz.gpg

# Decrypt tar stream
gpg --batch --yes -d -i backup.tar.gz.gpg | tar xz -C /restore

# Symmetric encrypt stream
tar cz /data | gpg --batch --yes --passphrase-fd 0 --pinentry-mode loopback \
    --symmetric -o backup.tar.gz.gpg <<< "$GPG_PASSPHRASE"

# Decrypt symmetric stream
gpg --batch --yes --passphrase-fd 0 --pinentry-mode loopback \
    -d backup.tar.gz.gpg <<< "$GPG_PASSPHRASE" | tar xz -C /restore
```

## Failure-Safe Behavior

### Exit Codes
GPG returns 0 on success, non-zero on failure. Use `set -e`:

```bash
set -euo pipefail
```

### Batch Mode (Non-Interactive)

```bash
# CRITICAL for scripts: always use --batch
# Prevents interactive prompts, uses defaults
gpg --batch --yes -r "$GPG_RECIPIENT" -e file

# --yes: overwrite output files without asking
gpg --batch --yes -r "$GPG_RECIPIENT" -o file.gpg -e file
```

### Status Monitoring

```bash
# Status output to fd (machine-readable)
gpg --batch --status-fd 2 -d file.gpg 2>&1 | grep -q "DECRYPTION_OKAY"

# Check for specific status codes
gpg --batch --status-fd 1 -d file.gpg | while read -r line; do
    case "$line" in
        "[GNUPG:] DECRYPTION_OKAY"*) echo "Decryption successful" ;;
        "[GNUPG:] DECRYPTION_FAILED"*) echo "Decryption failed"; exit 1 ;;
    esac
done
```

### Atomic Writes

```bash
TMPFILE=$(mktemp)
trap 'rm -f "$TMPFILE"' EXIT

gpg --batch --yes -r "$GPG_RECIPIENT" -o "$TMPFILE" -e data.tar.gz
mv "$TMPFILE" data.tar.gz.gpg
```

### Throw Key IDs (Privacy)

```bash
# Don't embed recipient key IDs in encrypted message
# Prevents traffic analysis; slower decryption (tries all keys)
gpg --batch --yes --throw-keyids -r "$GPG_RECIPIENT" -e file
```

## Key Management Cautions

1. **Keyring location**: `~/.gnupg/` — secure with `chmod 700`
2. **Private key protection**: `chmod 600 ~/.gnupg/private-keys-v1.d/*`
3. **Passphrase in scripts**: prefer `--passphrase-fd` over env vars (visible in `/proc`)
4. **Batch mode**: always use `--batch` in scripts to prevent hangs
5. **Key expiration**: set expiration on keys; rotate regularly
6. **Trust model**: for backups, use `--trust-model always` to skip trust DB checks
7. **Agent interaction**: use `--pinentry-mode loopback` to avoid GUI prompts
8. **Symmetric cache**: GPG caches symmetric passphrases; use `--no-symkey-cache` to disable
9. **Key backup**: export and securely store secret keys separately

## Trust Model for Scripts

```bash
# Skip trust database checks (backup keys don't need WoT)
gpg --batch --yes --trust-model always -r "$GPG_RECIPIENT" -e file

# Or set recipient key to ultimate trust
echo "keyid:6:::$(gpg --list-keys --with-colons "$GPG_RECIPIENT" | grep '^fpr' | head -1 | cut -d: -f10)" | gpg --import-ownertrust
```

## Complete Backup Script Example

```bash
#!/usr/bin/env bash
set -euo pipefail

# Config
BACKUP_DIR="/data/backups"
GPG_RECIPIENT="backup@example.com"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="backup-${TIMESTAMP}.tar.gz.gpg"
TMPFILE=$(mktemp)

trap 'rm -f "$TMPFILE"' EXIT

# Encrypt with GPG (public key)
tar cz -C /data important_stuff | \
    gpg --batch --yes --trust-model always \
        -r "$GPG_RECIPIENT" -o "$TMPFILE" -e

# Atomic move
mv "$TMPFILE" "${BACKUP_DIR}/${BACKUP_NAME}"

# Cleanup old backups (keep 7 days)
find "$BACKUP_DIR" -name "backup-*.tar.gz.gpg" -mtime +7 -delete

echo "Backup: ${BACKUP_NAME}"
```

## Symmetric Backup Script (No Keys)

```bash
#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/data/backups"
PASSPHRASE_FILE="/etc/gpg-passphrase.txt"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="backup-${TIMESTAMP}.tar.gz.gpg"
TMPFILE=$(mktemp)

trap 'rm -f "$TMPFILE"' EXIT

# Encrypt symmetric (passphrase from file)
tar cz -C /data important_stuff | \
    gpg --batch --yes \
        --passphrase-file "$PASSPHRASE_FILE" \
        --pinentry-mode loopback \
        --no-symkey-cache \
        --symmetric -o "$TMPFILE"

mv "$TMPFILE" "${BACKUP_DIR}/${BACKUP_NAME}"
find "$BACKUP_DIR" -name "backup-*.tar.gz.gpg" -mtime +7 -delete
echo "Backup: ${BACKUP_NAME}"
```

## Restore Example

```bash
#!/usr/bin/env bash
set -euo pipefail

GPG_RECIPIENT="backup@example.com"
BACKUP_FILE="$1"
RESTORE_DIR="/data/restore"

# Decrypt (private key must be in keyring)
gpg --batch --yes -d "$BACKUP_FILE" | tar xz -C "$RESTORE_DIR"
echo "Restored to $RESTORE_DIR"
```

## GPG vs age: Quick Comparison

| Feature | age | GPG |
|---------|-----|-----|
| Complexity | Simple | Complex |
| Key format | Small text | PGP packets |
| SSH keys | Yes | No |
| Symmetric | Yes (interactive) | Yes (scriptable) |
| Batch scripts | Native stdin/stdout | Requires --batch |
| Trust model | None needed | Web of Trust |
| Post-quantum | v1.3.0+ | Via experimental builds |
| Env var keys | Shell vars only | --passphrase-fd |

## Links

- **Homepage**: https://gnupg.org
- **Documentation**: https://gnupg.org/documentation/
- **Manual**: https://gnupg.org/documentation/manuals/gnupg/
- **GnuPG Handbook**: https://gnupg.org/gph/en/manual.html
- **FAQ**: https://gnupg.org/faq.html
