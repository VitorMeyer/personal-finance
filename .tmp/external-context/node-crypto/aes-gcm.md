---
source: Node.js documentation
library: Node.js crypto
package: node:crypto
topic: AES-GCM encryption, PBKDF2, key derivation for field-level encryption
fetched: 2026-06-18
official_docs: https://nodejs.org/api/crypto.html
---

# Node.js Crypto - AES-GCM for Field-Level Encryption

## AES-256-GCM (Recommended for Application-Level Encryption)

### Encryption
```typescript
import { createCipheriv, randomBytes, scryptSync } from 'node:crypto';

// Key derivation from passphrase
const password = 'your-passphrase';
const salt = randomBytes(16);
const key = scryptSync(password, salt, 32); // 256 bits

// Encrypt
const iv = randomBytes(12); // 96-bit IV for GCM
const cipher = createCipheriv('aes-256-gcm', key, iv);
let encrypted = cipher.update(plaintext, 'utf8', 'hex');
encrypted += cipher.final('hex');
const authTag = cipher.getAuthTag(); // 16 bytes

// Store: salt + iv + authTag + encrypted
const result = Buffer.concat([salt, iv, authTag, Buffer.from(encrypted, 'hex')]);
```

### Decryption
```typescript
import { createDecipheriv, scryptSync } from 'node:crypto';

// Extract components
const salt = result.subarray(0, 16);
const iv = result.subarray(16, 28);
const authTag = result.subarray(28, 44);
const encrypted = result.subarray(44);

// Derive same key
const key = scryptSync(password, salt, 32);

// Decrypt with auth tag verification
const decipher = createDecipheriv('aes-256-gcm', key, iv);
decipher.setAuthTag(authTag);
let decrypted = decipher.update(encrypted, undefined, 'utf8');
decrypted += decipher.final('utf8'); // Throws if auth tag invalid
```

## Key Derivation Functions

### PBKDF2 (NIST Standard)
```typescript
import { pbkdf2Sync } from 'node:crypto';

const salt = randomBytes(16);
const key = pbkdf2Sync(password, salt, 310000, 32, 'sha512');
// 310,000 iterations recommended by OWASP 2023
```

### scrypt (Memory-Hard, Preferred)
```typescript
import { scryptSync } from 'node:crypto';

const salt = randomBytes(16);
const key = scryptSync(password, salt, 32, {
  N: 16384,  // CPU/memory cost
  r: 8,      // block size
  p: 1       // parallelization
});
```

### HKDF (For Key Derivation from Existing Key Material)
```typescript
import { hkdfSync } from 'node:crypto';

const derivedKey = hkdfSync('sha256', masterKey, salt, info, 32);
```

## Best Practices for Field-Level Encryption

### 1. Authenticated Encryption (AEAD)
- **Always use AES-256-GCM** (or ChaCha20-Poly1305)
- Auth tag prevents tampering - **never skip verification**
- Each encryption needs a unique IV/nonce

### 2. IV/Nonce Management
```typescript
// ALWAYS generate fresh random IV for each encryption
const iv = randomBytes(12); // 96-bit for AES-GCM

// NEVER reuse IV with same key
// NEVER use counter-based IV without proper management
```

### 3. Key Derivation
- Use scrypt or PBKDF2 with high iterations
- Store salt alongside ciphertext (not secret)
- Minimum 32-byte (256-bit) keys for AES-256

### 4. Storage Format
```
[salt][iv][authTag][ciphertext]
 16B   12B   16B    variable
```

### 5. Deterministic vs Randomized Encryption
**Randomized (Recommended for most fields)**:
- Different ciphertext for same plaintext
- Cannot query by encrypted value
- Better security

**Deterministic (For queryable fields)**:
- Same plaintext → same ciphertext
- Allows equality queries
- Reveals patterns (frequency analysis risk)
- Use HMAC-SHA256 for deterministic "encryption"

```typescript
import { createHmac } from 'node:crypto';

function deterministicEncrypt(plaintext: string, key: Buffer): string {
  return createHmac('sha256', key).update(plaintext).digest('hex');
}
```

## Key Rotation Strategy
1. Encrypt with new key
2. Store key version identifier with ciphertext
3. On read, identify key version → decrypt with old key → re-encrypt with new key
4. Background job to re-encrypt all data

```typescript
interface EncryptedField {
  v: number;      // key version
  d: string;      // ciphertext (hex)
}
```
