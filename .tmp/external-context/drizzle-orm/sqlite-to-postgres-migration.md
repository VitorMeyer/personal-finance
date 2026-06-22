---
source: Synthesized from Drizzle docs + SQLite/PostgreSQL type references
library: drizzle-orm
package: drizzle-orm
topic: SQLite to PostgreSQL migration differences
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/column-types/pg
---

# SQLite → PostgreSQL Migration Guide (Drizzle ORM)

## 1. Import Changes

```typescript
// BEFORE (SQLite)
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { drizzle } from 'drizzle-orm/better-sqlite3';

// AFTER (PostgreSQL)
import { pgTable, text, integer, varchar, timestamp, uuid, boolean, jsonb } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/node-postgres';
```

## 2. Table Definition Changes

```typescript
// BEFORE (SQLite)
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

// AFTER (PostgreSQL)
export const users = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  createdAt: timestamp().defaultNow(),
});
```

## 3. Type Mapping Cheat Sheet

| SQLite (Drizzle) | PostgreSQL (Drizzle) | Notes |
|-------------------|----------------------|-------|
| `integer('id').primaryKey({ autoIncrement: true })` | `integer().primaryKey().generatedAlwaysAsIdentity()` | PG uses identity columns |
| `text('name')` | `varchar({ length: 255 })` or `text()` | PG has `text` (unlimited) and `varchar(n)` |
| `integer('active', { mode: 'boolean' })` | `boolean()` | PG has native boolean |
| `text('data', { mode: 'json' })` | `jsonb()` | PG has native JSON types |
| `text('created_at')` | `timestamp()` | PG has native timestamp |
| `integer('amount', { mode: 'number' })` | `integer()` or `numeric({ precision: 10, scale: 2 })` | PG has `numeric` for exact decimals |
| N/A | `uuid().defaultRandom()` | PG has native UUID type |
| N/A | `pgEnum('status', ['active', 'inactive'])` | PG has native enums |

## 4. Connection Changes

```typescript
// BEFORE (SQLite - synchronous)
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

const sqlite = new Database('sqlite.db');
const db = drizzle(sqlite);

// AFTER (PostgreSQL - async)
import { drizzle } from 'drizzle-orm/node-postgres';

const db = drizzle(process.env.DATABASE_URL!);
```

## 5. Query Pattern Differences

### SQLite (synchronous) → PostgreSQL (async/await)

```typescript
// BEFORE (SQLite - may be sync depending on driver)
const users = db.select().from(usersTable).all();
const user = db.select().from(usersTable).where(eq(usersTable.id, 1)).get();

// AFTER (PostgreSQL - always async)
const users = await db.select().from(usersTable);
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, 1));
```

**Key**: All PostgreSQL queries are async. Ensure all query calls use `await`.

## 6. Drizzle Config Changes

```typescript
// BEFORE (SQLite)
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  dbCredentials: { url: 'sqlite.db' },
});

// AFTER (PostgreSQL)
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
```

## 7. Common Gotchas

### Boolean Handling
SQLite stores booleans as 0/1 integers. PostgreSQL has native `boolean()`.
```typescript
// SQLite workaround
isActive: integer('is_active', { mode: 'boolean' }).default(false)

// PostgreSQL native
isActive: boolean().default(false)
```

### Date/Time
SQLite stores dates as text/integer. PostgreSQL has `timestamp`, `date`, `time`.
```typescript
// SQLite
createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`)

// PostgreSQL
createdAt: timestamp().defaultNow()
```

### JSON Storage
SQLite stores JSON as text. PostgreSQL has `json` and `jsonb` (binary, indexable).
```typescript
// SQLite
metadata: text('metadata', { mode: 'json' })

// PostgreSQL (prefer jsonb)
metadata: jsonb().$type<{ key: string }>()
```

### Primary Keys
SQLite auto-increment uses `{ autoIncrement: true }`. PostgreSQL uses identity columns.
```typescript
// SQLite
id: integer('id').primaryKey({ autoIncrement: true })

// PostgreSQL
id: integer().primaryKey().generatedAlwaysAsIdentity()
// or
id: serial().primaryKey()
```

### String Length
SQLite `text` has no length limit. PostgreSQL `varchar(n)` requires length.
```typescript
// SQLite - no length needed
name: text('name')

// PostgreSQL - specify length or use text()
name: varchar({ length: 255 })
// or
name: text()  // unlimited
```

## 8. Migration Steps

1. Install PostgreSQL packages: `npm i drizzle-orm pg dotenv && npm i -D drizzle-kit @types/pg`
2. Set up Docker PostgreSQL (see docker-postgres-setup.md)
3. Update `.env` with `DATABASE_URL`
4. Rewrite schema using `pgTable` imports
5. Update `drizzle.config.ts` to `dialect: 'postgresql'`
6. Generate migration: `npx drizzle-kit generate`
7. Apply migration: `npx drizzle-kit migrate`
8. Update all query calls to use `await` (PostgreSQL is async)
9. Export/import data if needed (pg_dump or custom script)
