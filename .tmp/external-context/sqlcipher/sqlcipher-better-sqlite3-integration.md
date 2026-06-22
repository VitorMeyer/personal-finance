---
source: Official docs + community knowledge
library: sqlcipher
package: sqlcipher
topic: sqlcipher-better-sqlite3-integration
fetched: 2026-06-18T00:00:00Z
official_docs: https://www.zetetic.net/sqlcipher/
---

# SQLCipher Integration with better-sqlite3

## Overview

SQLCipher is an open-source extension to SQLite that provides transparent 256-bit AES encryption. It is a drop-in replacement for SQLite — meaning it can be used as a custom amalgamation with better-sqlite3.

## How SQLCipher Works with better-sqlite3

SQLCipher replaces the standard `sqlite3.c` and `sqlite3.h` files with its own amalgamation that includes encryption. The better-sqlite3 native module compiles against this amalgamation, producing a Node.js addon that supports encrypted databases.

## Prerequisites: OpenSSL / libcrypto

SQLCipher **requires** OpenSSL (libcrypto) for its cryptographic operations.

### macOS
```bash
# Install OpenSSL via Homebrew
brew install openssl

# Set environment variables for compilation
export LDFLAGS="-L/opt/homebrew/opt/openssl/lib"
export CPPFLAGS="-I/opt/homebrew/opt/openssl/include"
export PKG_CONFIG_PATH="/opt/homebrew/opt/openssl/lib/pkgconfig"
```

Note: On Apple Silicon Macs, Homebrew installs to `/opt/homebrew`. On Intel Macs it's `/usr/local`.

### Linux (Debian/Ubuntu)
```bash
sudo apt-get update
sudo apt-get install -y libssl-dev build-essential python3
```

### Linux (RHEL/CentOS/Fedora)
```bash
sudo dnf install openssl-devel gcc-c++ make python3
```

## Building SQLCipher Amalgamation

### Option 1: Build from SQLCipher Source

```bash
# Clone SQLCipher
git clone https://github.com/sqlcipher/sqlcipher.git
cd sqlcipher

# Configure with OpenSSL
./configure --enable-tempstore=yes CFLAGS="-DSQLITE_HAS_CODEC" \
    LDFLAGS="-lcrypto"

# Build the amalgamation
make sqlite3.c

# The amalgamation files are in the build directory
# Copy them to your project
mkdir -p /path/to/your/project/sqlcipher-amalgamation
cp sqlite3.c /path/to/your/project/sqlcipher-amalgamation/
cp sqlite3.h /path/to/your/project/sqlcipher-amalgamation/
```

### Option 2: Using Pre-built Amalgamation

Some package managers or community builds provide pre-built SQLCipher amalgamations. Ensure they match your target platform and OpenSSL version.

## Required Compile-Time Defines for SQLCipher

Add these to the **top** of your `sqlite3.c` (the SQLCipher amalgamation):

```c
#define SQLITE_HAS_CODEC 1
#define SQLITE_TEMP_STORE 2
#define SQLITE_THREADSAFE 2
```

### Additional Recommended Options

```c
// Enable foreign keys by default (matches better-sqlite3 defaults)
#define SQLITE_DEFAULT_FOREIGN_KEYS 1

// Enable WAL mode (recommended for performance)
#define SQLITE_DEFAULT_WAL_SYNCHRONOUS 1

// Match better-sqlite3's default cache size
#define SQLITE_DEFAULT_CACHE_SIZE -16000

// Disable deprecated APIs
#define SQLITE_OMIT_DEPRECATED 1
```

## OpenSSL Linking for node-gyp

The better-sqlite3 native build must link against libcrypto. You may need to set environment variables before npm install:

### macOS (Apple Silicon)
```bash
export LDFLAGS="-L/opt/homebrew/opt/openssl/lib"
export CPPFLAGS="-I/opt/homebrew/opt/openssl/include"
export PKG_CONFIG_PATH="/opt/homebrew/opt/openssl/lib/pkgconfig"
```

### macOS (Intel)
```bash
export LDFLAGS="-L/usr/local/opt/openssl/lib"
export CPPFLAGS="-I/usr/local/opt/openssl/include"
export PKG_CONFIG_PATH="/usr/local/opt/openssl/lib/pkgconfig"
```

### Linux
```bash
# Usually found automatically via pkg-config if libssl-dev is installed
# If not, manually set:
export LDFLAGS="-L/usr/lib -lcrypto"
export CPPFLAGS="-I/usr/include/openssl"
```

## Project Structure

```
project/
├── sqlcipher-amalgamation/
│   ├── sqlite3.c          # SQLCipher amalgamation (with compile-time options at top)
│   └── sqlite3.h          # SQLCipher header
├── src/
│   └── db/
│       └── index.ts       # Database connection
├── package.json           # With preinstall script
└── drizzle.config.ts
```

## package.json Configuration

```json
{
  "name": "your-project",
  "scripts": {
    "preinstall": "npm install better-sqlite3 --no-save --build-from-source --sqlite3=\"$(pwd)/sqlcipher-amalgamation\"",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate"
  },
  "dependencies": {
    "drizzle-orm": "^0.x.x"
  },
  "devDependencies": {
    "drizzle-kit": "^0.x.x",
    "@types/better-sqlite3": "^7.x.x"
  }
}
```

**Note**: `better-sqlite3` is NOT in `dependencies` — it's installed via the `preinstall` script.

## Alternative: Using `better-sqlite3-builds` or Forks

Some community forks provide pre-built SQLCipher bindings:
- `better-sqlite3-multiple-ciphers` — Supports SQLCipher and other encryption extensions
- These may simplify the build process but add a dependency on third-party maintenance

## Verification: Confirming SQLCipher Is Active

### 1. Check PRAGMA cipher_version
```typescript
import Database from 'better-sqlite3';

const db = new Database('encrypted.db', { verbose: console.log });

// This PRAGMA only exists in SQLCipher builds
const result = db.pragma('cipher_version');
console.log('Cipher version:', result);

// If SQLCipher is active, this returns version info
// If standard SQLite, this throws an error
```

### 2. Check PRAGMA cipher_provider
```typescript
const provider = db.pragma('cipher_provider');
console.log('Cipher provider:', provider);
// Expected: "openssl" or similar
```

### 3. Encrypt a Database and Verify
```typescript
const db = new Database(':memory:');

// Set encryption key (SQLCipher-specific)
db.pragma("key = 'your-secret-passphrase'");

// Create a test table
db.exec('CREATE TABLE test (id INTEGER PRIMARY KEY, value TEXT)');
db.exec("INSERT INTO test VALUES (1, 'hello')");

const row = db.prepare('SELECT * FROM test WHERE id = 1').get();
console.log(row);
// { id: 1, value: 'hello' }
```

### 4. Verify File Is Encrypted
```bash
# Try to read the database file directly
# An encrypted DB shows binary garbage, not readable SQL
hexdump -C encrypted.db | head -5

# Standard SQLite shows "SQLite format 3" header
# Encrypted SQLCipher shows random bytes
```

## SQLCipher-Specific PRAGMAs

Once SQLCipher is active, these PRAGMAs become available:

```typescript
// Set/change encryption key
db.pragma("key = 'passphrase'");

// Set encryption cipher
db.pragma("cipher = 'aes-256-cbc'");

// Set KDF iterations
db.pragma("kdf_iter = 256000");

// Rekey (change encryption key)
db.pragma("rekey = 'new-passphrase'");

// HMAC settings
db.pragma("cipher_use_hmac = ON");

// Plaintext header size (for storing unencrypted metadata)
db.pragma("cipher_plaintext_header_size = 0");
```

## Common Pitfalls

1. **Forgetting OpenSSL**: The #1 build failure. SQLCipher requires libcrypto. Install OpenSSL development headers.

2. **Wrong Homebrew path on macOS**: Apple Silicon uses `/opt/homebrew`, Intel uses `/usr/local`.

3. **Preinstall script not running**: Ensure `better-sqlite3` is NOT in `dependencies`, or npm may skip the preinstall.

4. **node_modules caching**: If you switch between encrypted/unencrypted builds, delete `node_modules` and rebuild.

5. **Prebuilt binaries override**: The `--build-from-source` flag is mandatory. Without it, npm downloads prebuilt binaries that use standard SQLite.

6. **WAL mode + encryption**: WAL journal files may not be encrypted by default in older SQLCipher versions. Use `PRAGMA cipher_page_size` and test carefully.

## Links

- SQLCipher Official: https://www.zetetic.net/sqlcipher/
- SQLCipher GitHub: https://github.com/sqlcipher/sqlcipher
- better-sqlite3 Compilation Docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md
- SQLite Compile Options: https://www.sqlite.org/compile.html
