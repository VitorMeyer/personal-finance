---
source: Context7 API
library: Drizzle ORM
package: drizzle-orm
topic: SQLite schema, indexes, foreign keys, migrations, drizzle-kit
fetched: 2026-06-16T00:00:00Z
official_docs: https://orm.drizzle.team/docs/get-started/sqlite-new
context7_id: /drizzle-team/drizzle-orm
---

# Drizzle ORM 0.45 — SQLite Schema & Migrations

## 1. SQLite Table Definition

```typescript
import { sqliteTable, integer, text, real, blob, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('email_idx').on(table.email),
  uniqueIndex('email_unique').on(table.email),
]);
```

## 2. Foreign Keys

### Inline Reference (Column-Level)

```typescript
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
});
```

### Table-Level Foreign Key (Multi-Column)

```typescript
export const posts = sqliteTable('posts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  authorId: integer('author_id').notNull(),
}, (table) => ({
  authorFk: foreignKey({
    columns: [table.authorId],
    foreignColumns: [users.id],
  }),
}));
```

## 3. Indexes

```typescript
import { index, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  // ...columns
}, (table) => [
  // Non-unique index
  index('email_idx').on(table.email),
  // Unique index
  uniqueIndex('email_unique').on(table.email),
  // Composite index
  index('name_email_idx').on(table.name, table.email),
]);
```

## 4. Relations (Drizzle Query API)

```typescript
import { relations } from 'drizzle-orm';

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  posts: many(posts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));
```

## 5. drizzle-kit Configuration

### `drizzle.config.ts`

```typescript
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
  // For file-based SQLite:
  dbCredentials: {
    url: './data/app.db',
  },
});
```

## 6. Migrations Workflow

### Generate Migration Files

```bash
# Generate SQL migration from schema changes
npx drizzle-kit generate

# With custom name
npx drizzle-kit generate --name add_sessions_table

# SQLite-specific
npx drizzle-kit generate --dialect sqlite --schema ./src/db/schema.ts --out ./drizzle
```

### Push Schema Directly (Dev)

```bash
# Push schema directly to database (no migration files)
npx drizzle-kit push
```

### Apply Migrations

```bash
# Apply pending migrations
npx drizzle-kit migrate
```

### Introspect Existing Database

```bash
# Pull schema from existing database
npx drizzle-kit introspect
```

## 7. Drizzle Instance Setup (SQLite + better-sqlite3)

```typescript
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

const sqlite = new Database('./data/app.db');
export const db = drizzle(sqlite, { schema });
```

## 8. Example: Users + Sessions Schema for Auth

```typescript
import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  uniqueIndex('email_unique').on(table.email),
]);

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),          // UUID or crypto.randomUUID()
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => [
  index('sessions_user_id_idx').on(table.userId),
  index('sessions_expires_at_idx').on(table.expiresAt),
]);

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));
```

## Key Notes for v0.45

- `integer('col', { mode: 'timestamp' })` stores Date as Unix timestamp integer in SQLite
- `$defaultFn` runs on insert when no value provided — use for `createdAt`
- `references(() => table.id, { onDelete: 'cascade' })` — SQLite foreign keys must be enabled via `PRAGMA foreign_keys = ON`
- `drizzle-kit generate` creates deterministic migration files — safe for version control
- `drizzle-kit push` is for rapid prototyping; use `generate` + `migrate` for production
