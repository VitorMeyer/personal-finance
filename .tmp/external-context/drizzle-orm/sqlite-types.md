---
source: Drizzle ORM docs
library: Drizzle ORM
package: drizzle-orm
topic: SQLite column types and custom types for encryption
fetched: 2026-06-18
official_docs: https://orm.drizzle.team/docs/column-types/sqlite
---

# Drizzle ORM - SQLite Column Types & Custom Types

## SQLite Storage Classes
SQLite has 5 storage classes: NULL, INTEGER, REAL, TEXT, BLOB

## Column Types

### blob() - Most Relevant for Encryption
```typescript
import { blob, sqliteTable } from "drizzle-orm/sqlite-core";

const table = sqliteTable('table', {
  blob: blob(),
  blobBuffer: blob({ mode: 'buffer' }),
  blobBigint: blob({ mode: 'bigint' }),
  blobJson: blob({ mode: 'json' }).$type<{ foo: string }>(),
});
```

### text() - For Encrypted Strings
```typescript
text()                    // plain text
text({ mode: 'json' })   // JSON stored as text
text({ enum: ["a", "b"] }) // enum inference
```

### integer()
```typescript
integer()                         // default
integer({ mode: 'number' })      // number
integer({ mode: 'boolean' })     // boolean (stored as 0/1)
integer({ mode: 'timestamp' })   // Date
integer({ mode: 'timestamp_ms' }) // timestamp in ms
```

## Custom Types for Encryption

### Using customType from drizzle-orm/sqlite-core
```typescript
import { customType } from 'drizzle-orm/sqlite-core';

// Encrypted text stored as blob
const encryptedText = customType<{
  data: string;
  driverData: Buffer;
}>({
  dataType() {
    return 'blob';
  },
  toDriver(value: string): Buffer {
    // Encrypt before storing
    return encrypt(value);
  },
  fromDriver(value: Buffer): string {
    // Decrypt after reading
    return decrypt(value);
  },
});

// Usage in schema
const usersTable = sqliteTable('users', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: encryptedText('name').notNull(),
  email: encryptedText('email').notNull(),
});
```

### Custom Type Interface
```typescript
export interface CustomTypeValues {
  data: unknown;           // TypeScript type for the column
  driverData?: unknown;    // What DB driver accepts
  driverOutput?: unknown;  // What DB driver returns
  config?: Record<string, unknown>;
  notNull?: boolean;
  default?: boolean;
}

export interface CustomTypeParams<T extends CustomTypeValues> {
  dataType: (config: T['config']) => string;  // SQL type string
  toDriver?: (value: T['data']) => T['driverData'];   // encrypt
  fromDriver?: (value: T['driverData']) => T['data'];  // decrypt
}
```

## Connection with better-sqlite3
```typescript
import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';

const sqlite = new Database('sqlite.db');
// If using SQLCipher, set key before Drizzle operations:
sqlite.pragma("key = 'your-passphrase'");
const db = drizzle(sqlite);
```

## Migrations
- `drizzle-kit generate` - generates SQL migration files
- `drizzle-kit migrate` - applies migrations
- `drizzle-kit push` - direct schema push (dev only)
- Migrations run as SQL files - PRAGMA key must be set before migration runs
