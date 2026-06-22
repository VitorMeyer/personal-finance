---
source: Context7 API
library: node.bcrypt.js
package: bcrypt
topic: password hashing, compare, salt rounds
fetched: 2026-06-16T00:00:00Z
official_docs: https://github.com/kelektiv/node.bcrypt.js
context7_id: /kelektiv/node.bcrypt.js
---

# bcrypt (node.bcrypt.js) — Password Hashing

## Overview

Native Node.js bcrypt implementation using C++ bindings (libuv + OpenSSL). Requires compilation during `npm install`. Standard choice for Node.js password hashing.

## 1. Hashing Passwords

### Async (Recommended)

```javascript
const bcrypt = require('bcrypt');
const saltRounds = 10;

const hash = await bcrypt.hash('myPassword', saltRounds);
// => '$2b$10$...'
```

### Sync (Scripts/CLI only — blocks event loop)

```javascript
const hash = bcrypt.hashSync('mySecret', 10);
```

## 2. Verifying Passwords

### Async (Recommended) — Timing-Attack Resistant

```javascript
async function login(username, plaintextPassword, db) {
  const user = await db.findUser(username);
  if (!user) return { success: false, reason: 'user not found' };

  const match = await bcrypt.compare(plaintextPassword, user.passwordHash);
  if (match) {
    return { success: true, user };
  }
  return { success: false, reason: 'invalid password' };
}
```

### Sync

```javascript
const match = bcrypt.compareSync('mySecret', hash); // true
const noMatch = bcrypt.compareSync('wrong', hash);   // false
```

### Edge Cases

```javascript
bcrypt.compareSync('', hash);        // false
bcrypt.compareSync('', '');          // false
bcrypt.compareSync('password', '');  // false
// All invalid inputs return false, never throw
```

## 3. API Reference

| Function | Signature | Returns |
|----------|-----------|---------|
| `bcrypt.hash(data, saltOrRounds)` | `(string\|Buffer, number\|string) → Promise<string>` | Hash string |
| `bcrypt.hashSync(data, saltOrRounds)` | `(string\|Buffer, number\|string) → string` | Hash string |
| `bcrypt.compare(data, hash)` | `(string\|Buffer, string) → Promise<boolean>` | Match result |
| `bcrypt.compareSync(data, hash)` | `(string\|Buffer, string) → boolean` | Match result |
| `bcrypt.genSalt(rounds?)` | `(number?) → Promise<string>` | Generated salt |

## Tradeoffs for This Project

### Pros
- Battle-tested, widely used in Node.js ecosystem
- Timing-safe comparison built-in
- Simple API

### Cons
- **Native C++ addon** — requires `node-gyp`, `python3`, C++ compiler at install time
- **Not pure JS** — may cause issues in Docker/CI/CD without build tools
- **Slower than argon2** for equivalent security (no memory-hardness)
- **Synchronous API blocks event loop** — always use async in web handlers

### Alternative: `bcryptjs` (pure JS)
- Zero native dependencies, drop-in compatible API
- ~30% slower than native bcrypt (acceptable for auth)
- Better for environments without C++ toolchain
