---
source: Official GitHub README + man page
library: age
package: age
topic: shell-scripting-backup-encryption
fetched: 2026-06-19
official_docs: https://github.com/FiloSottile/age
man_page: https://filippo.io/age/age.1
---

# age — Shell Script Backup Encryption Guide

## Overview

age is a simple, modern, secure file encryption tool. UNIX-style composability, small explicit keys, no config options. v1.3.1 (Dec 2025).

## Key Generation

```bash
# Generate identity (secret key) file
age-keygen -o key.txt
# Output: Public key: age1...

# Extract public key from identity file
age-keygen -y key.txt > recipient.txt

# Post-quantum keys (v1.3.0+)
age-keygen -pq -o key.txt
```

## Recipient/Key Env Var Patterns

age does NOT have built-in env var support for recipients. Use shell variables:

```bash
# Store recipient in env var
export AGE_RECIPIENT="age1ql3z7hjy54pw3hyww5ayyfg7zqgvc7w3j2elw8zmrj2kg5sfn9aqmcac8p"

# Use in encryption
echo "secret" | age -r "$AGE_RECIPIENT" -o file.age

# Multiple recipients via env (space-separated)
export AGE_RECIPIENTS="age1... age1..."
# Must iterate: use array
IFS=' ' read -ra RECIPIENTS <<< "$AGE_RECIPIENT_ARGS"
age "${RECIPIENTS[@]/#/-r }" file > file.age
```

### Recipient Files (Recommended for Scripts)

```bash
# recipients.txt — one key per line, # comments, blank lines ignored
# Alice
age1ql3z7hjy54pw3hyww5ayyfg7zqgvc7w3j2elw8zmrj2kg5sfn9aqmcac8p
# Bob
age1lggyhqrw2nlhcxprm67z43rta597azn8gknawjehu9d9dl0jq3yqqvfafg

# Encrypt to file
age -R recipients.txt file > file.age

# Read recipients from stdin
cat recipients.txt | age -R - file > file.age
```

### Identity File Patterns

```bash
# Decrypt with identity file
age -d -i key.txt file.age > file

# Multiple identity files (any unused ones ignored)
age -d -i key1.txt -i key2.txt file.age > file

# Read identity from stdin
echo "$AGE_SECRET_KEY" | age -d -i - file.age > file
```

## Stream Encryption/Decryption (Piping)

age defaults to stdin/stdout — perfect for shell pipelines:

```bash
# Encrypt tar stream
tar cvz ~/data | age -r "$AGE_RECIPIENT" > data.tar.gz.age

# Decrypt tar stream
age -d -i key.txt data.tar.gz.age | tar xz -C /restore

# Encrypt from stdin, output to file
echo "secret data" | age -r "$AGE_RECIPIENT" -o secret.age

# Decrypt to stdout
age -d -i key.txt secret.age

# Pipe between processes
cat plaintext | age -r "$AGE_RECIPIENT" | curl -T - https://backup.example.com/upload
```

## Failure-Safe Behavior

### Exit Codes
age returns non-zero on failure. Always check `$?` or use `set -e`:

```bash
set -euo pipefail

# Encrypt — fail hard if encryption fails
tar cvz ~/data | age -r "$AGE_RECIPIENT" > data.tar.gz.age

# Decrypt — fail hard if decryption fails
age -d -i key.txt data.tar.gz.age | tar xz -C /restore
```

### Atomic Writes (Avoid Partial Files)

```bash
# Encrypt to temp, then move (atomic on same filesystem)
TMPFILE=$(mktemp)
trap 'rm -f "$TMPFILE"' EXIT

age -r "$AGE_RECIPIENT" -o "$TMPFILE" data.tar.gz
mv "$TMPFILE" data.tar.gz.age
```

### Verify Before Overwriting

```bash
# age overwrites OUTPUT if it exists — no confirmation
# Always use -o explicitly; default stdout is safe for pipes

# Safe pattern: check before overwriting
OUTFILE="backup.age"
if [[ -f "$OUTFILE" ]]; then
    echo "ERROR: $OUTFILE exists. Aborting." >&2
    exit 1
fi
age -r "$AGE_RECIPIENT" -o "$OUTFILE" data.tar.gz
```

### SSH Key Support (No Extra Keygen Needed)

```bash
# Encrypt to SSH public key
age -R ~/.ssh/id_ed25519.pub file > file.age

# Decrypt with SSH private key
age -d -i ~/.ssh/id_ed25519 file.age > file

# Encrypt to GitHub user's keys
curl https://github.com/username.keys | age -R - file > file.age
```

⚠️ SSH key support embeds a public key tag (trackable). SSH keys on YubiKeys cannot decrypt.

## Passphrase Encryption (Interactive Only)

```bash
# Encrypt with passphrase (interactive prompt)
age -p file > file.age

# Decrypt passphrase-encrypted file (interactive prompt)
age -d file.age > file
```

⚠️ Not suitable for unattended scripts — passphrase prompt blocks.

## Inspecting Encrypted Files

```bash
# Human-readable metadata
age-inspect file.age

# Machine-readable (for scripts)
age-inspect --json file.age
```

## Key Management Cautions

1. **Key file permissions**: `chmod 600 key.txt` — restrict to owner only
2. **No passphrase-encrypted identity in cron**: use unencrypted identity files with tight filesystem permissions
3. **Backup keys separately**: identity files are NOT recoverable if lost
4. **Recipient files are public-safe**: can be stored/shared freely
5. **SSH keys embed tracking tags**: age native keys do not
6. **Passphrase-protected identity files**: useful for remote storage, but require interactive unlock

## Complete Backup Script Example

```bash
#!/usr/bin/env bash
set -euo pipefail

# Config
BACKUP_DIR="/data/backups"
RECIPIENT_FILE="/etc/age/recipients.txt"
IDENTITY_FILE="/etc/age/backup-key.txt"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="backup-${TIMESTAMP}.tar.gz.age"
TMPFILE=$(mktemp)

trap 'rm -f "$TMPFILE"' EXIT

# Encrypt
tar cz -C /data important_stuff | \
    age -R "$RECIPIENT_FILE" -o "$TMPFILE"

# Atomic move
mv "$TMPFILE" "${BACKUP_DIR}/${BACKUP_NAME}"

# Cleanup old backups (keep 7 days)
find "$BACKUP_DIR" -name "backup-*.tar.gz.age" -mtime +7 -delete

echo "Backup: ${BACKUP_NAME}"
```

## Restore Example

```bash
#!/usr/bin/env bash
set -euo pipefail

IDENTITY_FILE="/etc/age/backup-key.txt"
BACKUP_FILE="$1"
RESTORE_DIR="/data/restore"

age -d -i "$IDENTITY_FILE" "$BACKUP_FILE" | tar xz -C "$RESTORE_DIR"
echo "Restored to $RESTORE_DIR"
```

## Links

- **Homepage**: https://age-encryption.org
- **GitHub**: https://github.com/FiloSottile/age
- **Man page**: https://filippo.io/age/age.1
- **Format spec**: https://age-encryption.org/v1
- **Plugins**: https://github.com/FiloSottile/awesome-age
