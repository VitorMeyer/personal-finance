---
source: Drizzle ORM Official Docs
library: drizzle-orm
package: drizzle-orm
topic: drizzle-sqlite-better-sqlite3-sqlcipher
fetched: 2026-06-18T00:00:00Z
official_docs: https://orm.drizzle.team/docs/get-started-sqlite
---

# Drizzle ORM + better-sqlite3 + SQLCipher Integration

## Overview

Drizzle ORM has native support for better-sqlite3 as a SQLite driver. When using SQLCipher with better-sqlite3, Drizzle works transparently — the encryption layer is invisible to the ORM.

**Source**: [Drizzle SQLite Docs](https://orm.drizzle.team/docs/get-started-sqlite)

## Drizzle better-sqlite3 Driver Setup

### Install Packages

```bash
npm i drizzle-orm better-sqlite3
npm i -D drizzle-kit @types/better-sqlite3
```

**With SQLCipher**: Replace `npm i better-sqlite3` with the preinstall script approach (see below).

### Initialize Connection

```typescript
import { drizzle } from 'drizzle-orm/better-sqlite3';

// Option A: Connection string
const db = drizzle(process.env.DB_FILE_NAME);

// Option B: With config
const db = drizzle({ connection: { source: process.env.DB_FILE_NAME }});

// Option C: Provide existing client (IMPORTANT for SQLCipher)
import Database from 'better-sqlite3';

const sqlite = new Database('encrypted.db');
sqlite.pragma("key = 'your-secret-key'");  // Set encryption key
const db = drizzle({ client: sqlite });
```

### Option C is Recommended for SQLCipher

Use the existing client pattern to set the encryption key before Drizzle wraps the connection:

```typescript
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

const sqlite = new Database('finance.db');
sqlite.pragma("key = 'your-secret-key'");
sqlite.pragma("cipher_page_size = 4096");
sqlite.pragma("kdf_iter = 256000");

const db = drizzle({ client: sqlite });
```

## Drizzle Schema Definition (SQLite)

```typescript
import { int, sqliteTable, text, real } from "drizzle-orm/sqlite-core";

export const usersTable = sqliteTable("users", {
  id: int().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  email: text().notNull().unique(),
});

export const transactionsTable = sqliteTable("transactions", {
  id: int().primaryKey({ autoIncrement: true }),
  userId: int().notNull().references(() => usersTable.id),
  amount: real().notNull(),
  description: text(),
});
```

## Drizzle Config (drizzle.config.ts)

```typescript
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.DB_FILE_NAME!,
  },
});
```

**Note for SQLCipher**: Drizzle Kit uses its own database connection for migrations. The `drizzle.config.ts` connection must also be able to open the encrypted database. See "Migration Caveats" below.

## Migrations with Drizzle Kit

**Source**: [Drizzle Kit Overview](https://orm.drizzle.team/docs/kit-overview)

### Generate Migrations
```bash
npx drizzle-kit generate
```

### Apply Migrations
```bash
npx drizzle-kit migrate
```

### Push (Direct Schema Sync — Development Only)
```bash
npx drizzle-kit push
```

## CRITICAL: Migration Caveats for SQLCipher

### 1. Drizzle Kit Uses Its Own Connection

`drizzle-kit generate` and `drizzle-kit migrate` create their **own** database connections. They do NOT use your application's connection. This means:

- **`drizzle-kit generate`**: Only reads your schema files, does NOT connect to the database. Works fine.
- **`drizzle-kit migrate`**: Connects to the database to apply migrations. **Must be able to open encrypted DB.**
- **`drizzle-kit push`**: Connects to the database directly. **Must be able to open encrypted DB.**

### 2. Encryption Key for Drizzle Kit

Drizzle Kit does NOT natively support setting PRAGMA key. Workarounds:

#### Option A: Use `push` with Custom Script
Instead of `drizzle-kit push`, write a custom migration runner:

```typescript
// scripts/migrate.ts
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

const sqlite = new Database('finance.db');
sqlite.pragma("key = 'your-secret-key'");

const db = drizzle({ client: sqlite });

migrate(db, { migrationsFolder: './drizzle' });

sqlite.close();
```

Run with: `npx tsx scripts/migrate.ts`

#### Option B: Use `drizzle-kit push` on Unencrypted DB, Then Encrypt
1. Create database without encryption
2. Run `drizzle-kit push` to apply schema
3. Encrypt the database using SQLCipher's `sqlcipher_export` or rekey

#### Option C: Use `drizzle-kit generate` Only
- Use `drizzle-kit generate` to create SQL migration files
- Apply migrations programmatically with your own encrypted connection
- Never use `drizzle-kit migrate` or `drizzle-kit push` directly

### 3. Recommended Migration Workflow for SQLCipher

```typescript
// 1. Generate migrations (no DB connection needed)
// npx drizzle-kit generate

// 2. Apply migrations with encryption support
// scripts/migrate.ts
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { resolve } from 'path';

const DB_PATH = resolve(__dirname, '../finance.db');
const ENCRYPTION_KEY = process.env.DB_ENCRYPTION_KEY!;

const sqlite = new Database(DB_PATH);
sqlite.pragma(`key = '${ENCRYPTION_KEY}'`);

const db = drizzle({ client: sqlite });

try {
  migrate(db, { migrationsFolder: resolve(__dirname, '../drizzle') });
  console.log('Migrations applied successfully');
} finally {
  sqlite.close();
}
```

### 4. Drizzle Kit Config for Generated Migrations Only

```typescript
// drizzle.config.ts
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'sqlite',
  // dbCredentials still needed for generate to know the dialect
  dbCredentials: {
    url: process.env.DB_FILE_NAME!,
  },
  // These options don't affect encryption handling
  breakpoints: true,
  strict: true,
  verbose: true,
});
```

### 5. SQLCipher-Specific PRAGMAs in Drizzle

You can execute SQLCipher PRAGMAs using Drizzle's `db.execute()`:

```typescript
import { sql } from 'drizzle-orm';

// Set key (must be done before any queries if using raw connection)
db.run(sql`PRAGMA key = 'your-secret-key'`);
db.run(sql`PRAGMA cipher_page_size = 4096`);

// Or use the underlying better-sqlite3 client
// (if you kept a reference to it)
```

### 6. Testing Migrations with SQLCipher

For tests, you may want in-memory encrypted databases:

```typescript
const sqlite = new Database(':memory:');
sqlite.pragma("key = 'test-key'");
const db = drizzle({ client: sqlite });

// Run migrations
migrate(db, { migrationsFolder: './drizzle' });
```

## Differences Between Drizzle SQLite Drivers

From the [Drizzle SQLite docs](https://orm.drizzle.team/docs/get-started-sqlite):

| Feature | libsql | better-sqlite3 | node:sqlite |
|---------|--------|----------------|-------------|
| Local file DB | Yes | Yes | Yes |
| Remote DB | Yes (Turso) | No | No |
| Encryption | Native (libsql) | Via SQLCipher | No |
| More ALTER statements | Yes | Limited | Limited |
| Extensions | Yes | Via custom build | No |
| Sync API | No | Yes | Yes |
| Async API | Yes | No | No |

**For SQLCipher**: better-sqlite3 is the only Drizzle-supported driver that works with SQLCipher encryption.

## Links

- Drizzle SQLite Docs: https://orm.drizzle.team/docs/get-started-sqlite
- Drizzle Kit Overview: https://orm.drizzle.team/docs/kit-overview
- Drizzle Migrations: https://orm.drizzle.team/docs/migrations
- Drizzle Config: https://orm.drizzle.team/docs/drizzle-config-file
