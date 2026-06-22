---
source: Context7 API
library: node-argon2
package: argon2
topic: password hashing, argon2id, verify, options
fetched: 2026-06-16T00:00:00Z
official_docs: https://github.com/ranisalt/node-argon2
context7_id: /ranisalt/node-argon2
---

# argon2 (node-argon2) — Password Hashing

## Overview

Node.js binding to the reference Argon2 implementation. Supports Argon2i, Argon2d, and Argon2id. **Winner of the Password Hashing Competition (PHC)**. Memory-hard — resistant to GPU/ASIC attacks.

## 1. Hashing Passwords

### Basic (Recommended Defaults)

```javascript
const argon2 = require('argon2');

const hash = await argon2.hash('my_password');
// Returns PHC string: $argon2id$v=19$m=65536,p=4,t=3$<salt>$<hash>
```

### Custom Parameters

```javascript
const hash = await argon2.hash('password', {
  type: argon2.argon2id,    // Default: argon2id (recommended)
  memoryCost: 65536,        // 64 MiB (default)
  timeCost: 3,              // 3 iterations (default)
  parallelism: 4,           // 4 threads (default)
  hashLength: 32,           // 32 bytes output (default)
});
```

### With Secret (Pepper)

```javascript
const secret = Buffer.from(process.env.PEPPER_SECRET);
const hash = await argon2.hash('password', { secret });
```

## 2. Verifying Passwords

### Basic — Timing-Safe

```javascript
const isValid = await argon2.verify(storedHash, submittedPassword);
if (isValid) {
  // Password correct
} else {
  // Password incorrect (returns false, not an error)
}
```

### With Secret

```javascript
const secret = Buffer.from(process.env.PEPPER_SECRET);
const isMatch = await argon2.verify(hash, 'password', { secret });
```

### Login Flow

```javascript
async function loginUser(username, password) {
  const user = await db.getUser(username);
  if (!user) return false;

  try {
    return await argon2.verify(user.passwordHash, password);
  } catch (err) {
    // Invalid hash format — not an argon2 hash
    console.error('Verification error:', err);
    return false;
  }
}
```

## 3. HashOptions Interface

```typescript
interface HashOptions {
  hashLength?: number;      // Default: 32
  timeCost?: number;        // Default: 3
  memoryCost?: number;      // Default: 65536 (64 MiB)
  parallelism?: number;     // Default: 4
  type?: 0 | 1 | 2;        // 0=argon2d, 1=argon2i, 2=argon2id (default)
  version?: number;         // Default: 0x13 (19)
  salt?: Buffer;            // Default: random 16 bytes
  associatedData?: Buffer;  // Default: empty
  secret?: Buffer;          // Default: empty
  raw?: boolean;            // Default: false (returns PHC string)
}
```

## 4. API Summary

| Function | Signature | Returns |
|----------|-----------|---------|
| `argon2.hash(password, options?)` | `(string\|Buffer, HashOptions?) → Promise<string\|Buffer>` | PHC-encoded hash |
| `argon2.verify(digest, password, options?)` | `(string, string\|Buffer, VerifyOptions?) → Promise<boolean>` | Match result |

## Tradeoffs for This Project

### Pros
- **Memory-hard** — strongest defense against GPU/ASIC cracking
- PHC winner, recommended by OWASP
- Pure JS fallback available (`@node-rs/argon2` is pure Rust/NAPI)
- Automatic random salt generation
- PHC string format stores all parameters — future-proof

### Cons
- **Native addon** — requires compilation (like bcrypt)
- Higher memory usage during hashing (~64 MiB per hash)
- Slightly more complex than bcrypt

### vs bcrypt for This Project
- **argon2 is the stronger choice** for password hashing security
- Memory-hardness makes brute-force attacks significantly harder
- `node-argon2` has native deps; consider `@node-rs/argon2` as a Rust-based alternative
- For a personal finance app with multi-user auth, argon2id is the recommended default
