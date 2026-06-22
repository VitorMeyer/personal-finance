---
source: Context7 API
library: drizzle-orm
package: drizzle-orm/postgres-js
topic: PostgreSQL async query patterns (select/insert/update/delete, postgres-js driver)
fetched: 2026-06-19T00:00:00Z
official_docs: https://orm.drizzle.team/docs/get-started-postgresql
---

# Drizzle ORM — PostgreSQL Async Query Patterns (postgres-js)

## 1. Connection Setup (postgres-js driver)

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// Basic — pass connection string directly
const db = drizzle(process.env.DATABASE_URL);

// With options (e.g., Supabase pooler — disable prepared statements)
const client = postgres(process.env.DATABASE_URL, { prepare: false });
const db = drizzle({ client });
```

> **Key:** All queries with postgres-js are **async** — always `await` or `.then()`. There are no synchronous `.all()`, `.get()`, `.run()` methods like in better-sqlite3.

---

## 2. SELECT — Always Returns Array

```typescript
import { eq } from 'drizzle-orm';

// All rows → User[]
const users = await db.select().from(usersTable);

// With filter → User[]
const filtered = await db.select().from(usersTable).where(eq(usersTable.id, 42));

// Partial select → { id: number; name: string }[]
const partial = await db.select({
  id: usersTable.id,
  name: usersTable.name,
}).from(usersTable);
```

### Single Row: limit(1) + destructure `[0]`

```typescript
// .limit(1) still returns an array — destructure to get single row or undefined
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
// user is User | undefined
```

### Single Row: findFirst() (relational query API)

```typescript
// Returns single object or undefined (auto-adds LIMIT 1)
const user = await db.query.users.findFirst({
  where: (users, { eq }) => eq(users.id, id),
});
// user is User | undefined
```

**Pattern summary:**
| SQLite pattern | PostgreSQL equivalent |
|---|---|
| `db.prepare("...").get(id)` | `const [row] = await db.select().from(t).where(eq(t.id, id)).limit(1)` |
| `db.prepare("...").all()` | `await db.select().from(t)` |
| `db.query.t.findFirst()` | `await db.query.t.findFirst({ where: ... })` |

---

## 3. INSERT — .returning() to get inserted row

PostgreSQL inserts return `undefined` by default. Use `.returning()` to get the inserted row(s) back.

```typescript
// Without .returning() → void (no data returned)
await db.insert(usersTable).values({ name: 'Alice', age: 25 });

// With .returning() → inserted row(s)
const [newUser] = await db.insert(usersTable)
  .values({ name: 'Alice', age: 25 })
  .returning();
// newUser: { id: number; name: string; age: number }

// Partial return
const [{ insertedId }] = await db.insert(usersTable)
  .values({ name: 'Alice', age: 25 })
  .returning({ insertedId: usersTable.id });
```

---

## 4. UPDATE — .returning() to get updated row

```typescript
// Without .returning() → void
await db.update(usersTable).set({ age: 31 }).where(eq(usersTable.email, email));

// With .returning() → updated row(s)
const updated = await db.update(usersTable)
  .set({ age: 31 })
  .where(eq(usersTable.email, email))
  .returning();
// updated: User[]

// Partial return
const [{ updatedId }] = await db.update(usersTable)
  .set({ name: 'Mr. Dan' })
  .where(eq(usersTable.name, 'Dan'))
  .returning({ updatedId: usersTable.id });
```

---

## 5. DELETE — .returning() to get deleted row

```typescript
// Without .returning() → void
await db.delete(usersTable).where(eq(usersTable.id, id));

// With .returning() → deleted row(s)
const deleted = await db.delete(usersTable)
  .where(eq(usersTable.name, 'Dan'))
  .returning();
// deleted: User[]

// Partial return
const [{ deletedId }] = await db.delete(usersTable)
  .where(eq(usersTable.name, 'Dan'))
  .returning({ deletedId: usersTable.id });
```

---

## 6. Key Differences from SQLite (better-sqlite3)

| Aspect | SQLite (better-sqlite3) | PostgreSQL (postgres-js) |
|---|---|---|
| Execution | Synchronous `.get()`, `.all()`, `.run()` | **Always async** — `await` required |
| Return shape | `.get()` → single object/undefined | `.select()` → **always array**, use `limit(1)` + destructure |
| INSERT result | `{ changes, lastInsertRowid }` | Use `.returning()` to get inserted row |
| UPDATE result | `{ changes }` | Use `.returning()` to get updated row |
| DELETE result | `{ changes }` | Use `.returning()` to get deleted row |
| Raw SQL | `db.prepare(sql).get(params)` | `await db.execute(sql)` or `await client.unsafe(sql)` |

---

## 7. Raw SQL with postgres-js

```typescript
// Drizzle's execute (returns array of rows)
const result = await db.execute(sql`SELECT * FROM users WHERE id = ${id}`);

// postgres-js client directly (if needed)
import postgres from 'postgres';
const client = postgres(process.env.DATABASE_URL);
const rows = await client`SELECT * FROM users WHERE id = ${id}`;
```

---

## 8. Common Migration Patterns

```typescript
// BEFORE (SQLite / better-sqlite3):
const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
const users = db.prepare('SELECT * FROM users').all();
const result = db.prepare('INSERT INTO users (name) VALUES (?)').run(name);
db.prepare('DELETE FROM users WHERE id = ?').run(id);

// AFTER (Drizzle + PostgreSQL):
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
const users = await db.select().from(usersTable);
const [newUser] = await db.insert(usersTable).values({ name }).returning();
await db.delete(usersTable).where(eq(usersTable.id, id));
```
