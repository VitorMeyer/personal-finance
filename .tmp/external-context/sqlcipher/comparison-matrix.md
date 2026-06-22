---
source: ExternalScout research
library: SQLCipher + Node.js crypto
package: sqlcipher + node:crypto
topic: Encryption approach comparison matrix for SQLite + better-sqlite3 + Drizzle
fetched: 2026-06-18
official_docs: N/A (synthesized)
---

# Database Encryption Approaches: Comparison Matrix

## Context
- **Stack**: Next.js App Router + TypeScript + SQLite via better-sqlite3 + Drizzle ORM
- **Use case**: Personal finance app (self-hosted/single-server MVP)

---

## Approach 1: SQLCipher (Full Database Encryption at Rest)

### How It Works
SQLCipher is a drop-in replacement for SQLite that encrypts the entire database file using AES-256-CBC (default) or AES-256-OFB. Every page is encrypted, including schema, indexes, and data.

### Integration with better-sqlite3
1. Download SQLCipher amalgamation (sqlite3.c + sqlite3.h)
2. Replace better-sqlite3's bundled SQLite files
3. Build better-sqlite3 from source: `npm install better-sqlite3 --build-from-source --sqlite3=./sqlcipher-amalgamation`
4. Set key via PRAGMA before first operation:
```typescript
const db = new Database('finance.db');
db.pragma("key = 'your-passphrase'");
// All subsequent queries are transparently encrypted/decrypted
```

### Drizzle ORM Compatibility
Drizzle works transparently with SQLCipher since it uses better-sqlite3 as the driver. No schema changes needed:
```typescript
import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';

const sqlite = new Database('finance.db');
sqlite.pragma(`key = '${process.env.DB_KEY}'`);
const db = drizzle(sqlite);
```

### Migration Implications
- Migrations run via drizzle-kit must also set PRAGMA key
- Custom migration script needed to set key before running SQL
- Schema changes work normally (encrypted transparently)

### Backup Implications
- Backups must be encrypted (use better-sqlite3's .backup() method)
- Or use sqlcipher_export() to create encrypted backup
- Unencrypted backups expose all data

### Performance
- ~5-15% overhead for most operations
- Larger page sizes (8192) can improve performance 5-30%
- KDF iterations add startup latency (~100ms with 256k iterations)

### Security Properties
- **Encryption**: AES-256-CBC with per-page HMAC (SQLCipher 4.x)
- **Integrity**: Per-page HMAC detects tampering
- **Key Derivation**: PBKDF2-HMAC-SHA512 (256k iterations default)
- **At-rest protection**: Entire database file encrypted
- **In-memory protection**: Optional cipher_memory_security PRAGMA

### Licensing
- **Community Edition**: Open source (BSD), free
- **Commercial/Enterprise**: Paid, includes VLE (Value Level Encryption)

---

## Approach 2: Application-Level Encryption (Node.js crypto AES-GCM)

### How It Works
Encrypt sensitive fields in application code before storing. Use Node.js `crypto` module with AES-256-GCM (authenticated encryption).

### Implementation Pattern
```typescript
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

// Key derivation
const key = scryptSync(process.env.MASTER_KEY, salt, 32);

// Encrypt field
function encryptField(plaintext: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]); // 12 + 16 + len
}

// Decrypt field
function decryptField(data: Buffer): string {
  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return decipher.update(encrypted, undefined, 'utf8') + decipher.final('utf8');
}
```

### Drizzle ORM Integration
Use Drizzle's `customType` for transparent encrypt/decrypt:
```typescript
import { customType } from 'drizzle-orm/sqlite-core';

const encryptedText = customType<{
  data: string;
  driverData: Buffer;
}>({
  dataType() { return 'blob'; },
  toDriver(value: string): Buffer { return encryptField(value); },
  fromDriver(value: Buffer): string { return decryptField(value); },
});

// Schema
const accounts = sqliteTable('accounts', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: encryptedText('name').notNull(),
  balance: encryptedText('balance').notNull(), // or use integer for balance
});
```

### Deterministic vs Randomized Encryption

**Randomized (Recommended for most fields)**:
- Different ciphertext each time
- Cannot query by encrypted value
- Better security (no pattern leakage)

**Deterministic (For equality queries)**:
- Same plaintext → same ciphertext
- Allows `WHERE encrypted_field = ?`
- Reveals frequency patterns
- Use HMAC-SHA256 instead of encryption

```typescript
import { createHmac } from 'node:crypto';

function deterministicHash(value: string, key: Buffer): string {
  return createHmac('sha256', key).update(value).digest('hex');
}

// Schema for queryable encrypted fields
const searchableEncryptedText = customType<{
  data: string;
  driverData: string;
  config: { hmacKey: Buffer };
}>({
  dataType() { return 'text'; },
  toDriver(value: string, config): string {
    return deterministicHash(value, config.hmacKey);
  },
  fromDriver(value: string): string {
    throw new Error('Cannot reverse HMAC - store original in separate column');
  },
});
```

### Key Rotation Strategy
```typescript
interface EncryptedField {
  v: number;  // key version
  d: Buffer;  // ciphertext
}

// On read: identify version → decrypt with old key → re-encrypt with new key
// Background job: re-encrypt all data with new key
```

### Performance
- Per-field overhead: ~0.01ms per encrypt/decrypt
- Minimal impact on read/write throughput
- No startup latency (key derivation once at app start)

### Security Properties
- **Encryption**: AES-256-GCM (authenticated encryption)
- **Integrity**: GCM auth tag per field
- **Key Derivation**: scrypt or PBKDF2 (configurable)
- **At-rest protection**: Only encrypted fields
- **Metadata leakage**: Table structure, unencrypted fields, row counts visible

---

## Approach 3: Hybrid (SQLCipher + Selective App-Level Encryption)

### How It Works
Use SQLCipher for base encryption, add application-level encryption for most sensitive fields (e.g., account numbers, SSN).

### Implementation
```typescript
// SQLCipher for base protection
sqlite.pragma("key = 'sqlcipher-passphrase'");

// Additional app-level encryption for ultra-sensitive fields
const ultraSensitive = customType<{ data: string; driverData: Buffer }>({
  dataType() { return 'blob'; },
  toDriver(value: string): Buffer { 
    return encryptWithSeparateKey(value, process.env.SENSITIVE_KEY); 
  },
  fromDriver(value: Buffer): string { 
    return decryptWithSeparateKey(value, process.env.SENSITIVE_KEY); 
  },
});
```

### When to Use
- Defense in depth
- Compliance requirements (PCI-DSS, HIPAA)
- Different key management for different sensitivity levels

---

## Comparison Matrix

| Aspect | SQLCipher | App-Level (AES-GCM) | Hybrid |
|--------|-----------|---------------------|--------|
| **Implementation complexity** | Medium (native module build) | Medium (crypto code) | High |
| **Drizzle compatibility** | ✅ Full (transparent) | ✅ Via customType | ✅ Both |
| **Query capability** | ✅ Full SQL | ⚠️ Limited (no encrypted queries) | ✅ Full + selective |
| **Performance overhead** | ~5-15% | ~0.01ms/field | Both |
| **Key management** | Single key | Multiple keys possible | Multiple keys |
| **Integrity protection** | Per-page HMAC | Per-field GCM tag | Both |
| **Metadata protection** | ✅ Schema encrypted | ❌ Schema visible | ✅ Schema encrypted |
| **Backup simplicity** | Encrypted backups | Manual encryption | Encrypted backups |
| **Migration effort** | Medium (build process) | Low (pure JS) | High |
| **Native module required** | ✅ Yes | ❌ No | ✅ Yes |

---

## Recommendation for Personal Finance MVP

### **Recommended: SQLCipher (Approach 1)**

**Rationale**:
1. **Simplicity**: Single key, transparent encryption, no crypto code to maintain
2. **Completeness**: Protects everything (schema, data, indexes, metadata)
3. **Drizzle compatibility**: Works without schema changes
4. **Integrity**: Per-page HMAC detects tampering
5. **Proven**: Used by Signal, 1Password, and many financial apps

**Implementation Steps**:
1. Download SQLCipher amalgamation
2. Configure build process (preinstall script)
3. Set PRAGMA key at connection startup
4. Store key in environment variable or secure key store
5. Configure encrypted backups

**When to Consider App-Level Instead**:
- Cannot use native modules (deployment constraints)
- Need to query encrypted fields with SQL
- Already have existing unencrypted database (migration difficulty)
- Different sensitivity levels need different keys

**Key Management for MVP**:
```typescript
// Environment variable (simplest)
const key = process.env.DB_ENCRYPTION_KEY;

// Or derive from passphrase
const key = scryptSync(process.env.DB_PASSPHRASE, fixedSalt, 32).toString('hex');
sqlite.pragma(`key = "x'${key}'"`);
```

**Backup Strategy**:
```typescript
// Encrypted backup via better-sqlite3
await db.backup('backup-encrypted.db', {
  progress({ totalPages, remainingPages }) {
    console.log(`Backup: ${((totalPages - remainingPages) / totalPages * 100).toFixed(1)}%`);
  }
});
```

---

## Sources
- better-sqlite3 API: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md
- better-sqlite3 Compilation: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md
- SQLCipher API: https://www.zetetic.net/sqlcipher/sqlcipher-api/
- Drizzle ORM Custom Types: https://orm.drizzle.team/docs/custom-types
- Node.js Crypto: https://nodejs.org/api/crypto.html
