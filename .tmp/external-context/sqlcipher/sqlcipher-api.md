---
source: Zetetic
library: SQLCipher
package: sqlcipher
topic: SQLCipher API - PRAGMA key, encryption, migration, backup
fetched: 2026-06-18
official_docs: https://www.zetetic.net/sqlcipher/sqlcipher-api/
---

# SQLCipher API

## Setting the Key

### PRAGMA key
Must be called BEFORE first database operation. Just-in-time key derivation at first use.

**Passphrase with Key Derivation (PBKDF2)**:
```sql
PRAGMA key = 'passphrase';
```
Default: 256,000 PBKDF2 iterations (512,000 SHA512 operations).

**Raw Key Data (No Key Derivation)**:
```sql
PRAGMA key = "x'2DD29CA851E7B56E4697B0E1F08507293D761A05CE4D1B628663F411A8086D99'";
```
Must be 64-char hex string → 32 bytes (256 bits).

**Testing the Key**:
```sql
PRAGMA key = 'passphrase';
SELECT count(*) FROM sqlite_master; -- if error, key is incorrect
```

## Changing the Key

### PRAGMA rekey
Must be called AFTER PRAGMA key. Re-encrypts every page with new key.
```sql
PRAGMA key = 'old passphrase';
PRAGMA rekey = 'new passphrase';
```
**Note**: Cannot encrypt a standard SQLite database - only changes key on existing encrypted DB.

## Key Options

### PRAGMA kdf_iter
Change PBKDF2 iterations. Must be called after PRAGMA key, before first operation.
```sql
PRAGMA key = 'blue valentines';
PRAGMA kdf_iter = '10000';
```

### PRAGMA cipher_kdf_algorithm
Default: PBKDF2_HMAC_SHA512. Also supports SHA256 and SHA1.

### PRAGMA cipher_use_hmac
Per-page HMAC for integrity validation (default ON since SQLCipher 2.0).

### PRAGMA cipher_memory_security
Full memory wiping - disabled by default due to performance impact.

## Migration and Compatibility

### PRAGMA cipher_migrate
In-place upgrade from SQLCipher 1.x, 2.x, 3.x to 4.x default settings.

### sqlcipher_export()
Copy entire database to attached database. Used for:
- Encrypt plaintext → encrypted
- Decrypt encrypted → plaintext
- Convert between SQLCipher versions

**Encrypt a plaintext database**:
```sql
ATTACH DATABASE 'encrypted.db' AS encrypted KEY 'testkey';
SELECT sqlcipher_export('encrypted');
DETACH DATABASE encrypted;
```

### ATTACH with KEY
```sql
ATTACH DATABASE 'encrypted.db' AS encrypted KEY 'testkey';
ATTACH DATABASE 'plaintext.db' AS plaintext KEY '';  -- empty key = no encryption
```

## Performance

### PRAGMA cipher_page_size
Default: 4096 bytes. Increasing can improve performance 5-30% for large operations.
Must be power of two between 512 and 65536.

### PRAGMA cipher_integrity_check
Verifies database based on per-page HMAC. Returns list of invalid pages.

## Licensing
- **Community Edition**: Open source, free
- **Commercial/Enterprise**: Requires license code via `PRAGMA cipher_license`
- Commercial includes Value Level Encryption (VLE) for partial encryption

## Key Integration Points for better-sqlite3
1. SQLCipher is a drop-in replacement for SQLite amalgamation
2. Replace `sqlite3.c` and `sqlite3.h` with SQLCipher amalgamation
3. Build better-sqlite3 from source with custom amalgamation
4. Call PRAGMA key via `db.pragma("key = 'passphrase'")` before any operations
5. All better-sqlite3 features (backup, transactions, etc.) work with SQLCipher
