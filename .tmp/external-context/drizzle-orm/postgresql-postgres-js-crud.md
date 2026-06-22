---
source: Official Drizzle ORM Docs (drizzle.team)
library: drizzle-orm
package: drizzle-orm/postgres-js
topic: PostgreSQL CRUD with postgres-js - replacing SQLite sync patterns
fetched: 2026-06-18T00:00:00Z
official_docs:
  - https://orm.drizzle.team/docs/get-started-postgresql
  - https://orm.drizzle.team/docs/select
  - https://orm.drizzle.team/docs/insert
  - https://orm.drizzle.team/docs/update
  - https://orm.drizzle.team/docs/delete
---

# Drizzle ORM - PostgreSQL with postgres-js: CRUD Execution Patterns

## Connection Setup (postgres.js driver)

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

// Simple connection string
const db = drizzle(process.env.DATABASE_URL);

// With config options
const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL,
    ssl: true
  }
});

// With existing postgres client
import postgres from 'postgres';
const queryClient = postgres(process.env.DATABASE_URL);
const db = drizzle({ client: queryClient });
```

**Packages**: `npm i drizzle-orm postgres` + `npm i -D drizzle-kit`

---

## KEY DIFFERENCE FROM SQLITE: All queries are ASYNC

SQLite with better-sqlite3 is synchronous (`db.get()`, `.all()`, `.run()`).
Drizzle with PostgreSQL/postgres-js is **always async** - every query returns a Promise.

---

## SELECT (replaces `.get()` and `.all()`)

### Get all rows (replaces `.all()`)
```typescript
const users = await db.select().from(usersTable);
// Type: { id: number; name: string; age: number | null; email: string }[]
```

### Get single row by ID (replaces `.get()`)
```typescript
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, 42));
// Type: { id: number; name: string; age: number | null; email: string } | undefined
```

**PITFALL**: `select()` always returns an array. Use destructuring `[user]` or `.limit(1)` for single rows.

### Partial select (specific columns)
```typescript
const results = await db.select({
  id: usersTable.id,
  name: usersTable.name,
}).from(usersTable);
```

### With filters
```typescript
import { eq, lt, gte, and, or } from 'drizzle-orm';

await db.select().from(usersTable).where(eq(usersTable.email, 'john@example.com'));
await db.select().from(usersTable).where(and(eq(usersTable.name, 'John'), gte(usersTable.age, 18)));
await db.select().from(usersTable).where(or(eq(usersTable.id, 1), eq(usersTable.id, 2)));
```

### Limit & Offset
```typescript
await db.select().from(usersTable).limit(10).offset(20);
```

### Order By
```typescript
import { asc, desc } from 'drizzle-orm';
await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
```

### Count
```typescript
const count = await db.$count(usersTable);
// Type: number

const filteredCount = await db.$count(usersTable, eq(usersTable.name, 'Dan'));
```

---

## INSERT (replaces `.run()` with insert)

### Basic insert (no returning)
```typescript
await db.insert(usersTable).values({ name: 'John', age: 30, email: 'john@example.com' });
// Returns void (no row data, no affected count)
```

### Insert with RETURNING (get inserted row back)
```typescript
const [inserted] = await db.insert(usersTable).values({
  name: 'John',
  age: 30,
  email: 'john@example.com'
}).returning();
// Type: { id: number; name: string; age: number; email: string }

// Partial returning
const [result] = await db.insert(usersTable).values({
  name: 'John',
  age: 30,
  email: 'john@example.com'
}).returning({ insertedId: usersTable.id });
// Type: { insertedId: number }
```

### Insert multiple rows
```typescript
await db.insert(usersTable).values([
  { name: 'John', age: 30, email: 'john@example.com' },
  { name: 'Dan', age: 25, email: 'dan@example.com' }
]);
```

### Upsert (ON CONFLICT DO UPDATE)
```typescript
await db.insert(usersTable)
  .values({ id: 1, name: 'Dan' })
  .onConflictDoUpdate({
    target: usersTable.id,
    set: { name: 'John' }
  });
```

### On conflict do nothing
```typescript
await db.insert(usersTable)
  .values({ id: 1, name: 'John' })
  .onConflictDoNothing();

// With explicit conflict target
await db.insert(usersTable)
  .values({ id: 1, name: 'John' })
  .onConflictDoNothing({ target: usersTable.id });
```

---

## UPDATE (replaces `.run()` with update)

### Basic update
```typescript
await db.update(usersTable)
  .set({ name: 'Mr. Dan' })
  .where(eq(usersTable.name, 'Dan'));
// Returns void (no affected count)
```

### Update with RETURNING
```typescript
const updated = await db.update(usersTable)
  .set({ name: 'Mr. Dan' })
  .where(eq(usersTable.name, 'Dan'))
  .returning();
// Type: { id: number; name: string; age: number; email: string }[]

// Partial returning
const updatedIds = await db.update(usersTable)
  .set({ name: 'Mr. Dan' })
  .where(eq(usersTable.name, 'Dan'))
  .returning({ updatedId: usersTable.id });
// Type: { updatedId: number }[]
```

### Update with SQL expressions
```typescript
await db.update(usersTable)
  .set({ updatedAt: sql`NOW()` })
  .where(eq(usersTable.name, 'Dan'));
```

### Update with limit (PostgreSQL supported)
```typescript
await db.update(usersTable).set({ verified: true }).limit(2);
```

---

## DELETE (replaces `.run()` with delete)

### Delete all rows
```typescript
await db.delete(usersTable);
// Returns void
```

### Delete with filter
```typescript
await db.delete(usersTable).where(eq(usersTable.name, 'Dan'));
// Returns void
```

### Delete with RETURNING
```typescript
const deleted = await db.delete(usersTable)
  .where(eq(usersTable.name, 'Dan'))
  .returning();
// Type: { id: number; name: string; age: number; email: string }[]

// Partial returning
const deletedIds = await db.delete(usersTable)
  .where(eq(usersTable.name, 'Dan'))
  .returning({ deletedId: usersTable.id });
// Type: { deletedId: number }[]
```

### Delete with limit
```typescript
await db.delete(usersTable).where(eq(usersTable.name, 'Dan')).limit(2);
```

---

## DETECTING AFFECTED ROW COUNT

**IMPORTANT PITFALL**: Drizzle ORM does NOT return affected row counts for insert/update/delete by default.

### Options to detect affected rows:

1. **Use `.returning()` and check array length** (RECOMMENDED for PostgreSQL)
```typescript
const deleted = await db.delete(usersTable)
  .where(eq(usersTable.name, 'Dan'))
  .returning();
console.log(`Deleted ${deleted.length} rows`);
```

2. **Use raw SQL execution for row count**
```typescript
const result = await db.execute(
  sql`DELETE FROM ${usersTable} WHERE ${usersTable.name} = 'Dan'`
);
// result.rowCount may be available depending on driver
```

3. **Select count first, then delete** (if you need to know before deleting)
```typescript
const count = await db.$count(usersTable, eq(usersTable.name, 'Dan'));
if (count > 0) {
  await db.delete(usersTable).where(eq(usersTable.name, 'Dan'));
}
```

---

## TRANSACTIONS

```typescript
await db.transaction(async (tx) => {
  const [user] = await tx.insert(usersTable).values({ name: 'John', age: 30, email: 'john@example.com' }).returning();
  await tx.insert(ordersTable).values({ userId: user.id, amount: 100 });
});
```

---

## MIGRATION: SQLite Sync → PostgreSQL Async Patterns

### Before (SQLite better-sqlite3):
```typescript
const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
const users = db.prepare('SELECT * FROM users').all();
db.prepare('INSERT INTO users (name) VALUES (?)').run('John');
db.prepare('UPDATE users SET name = ? WHERE id = ?').run('NewName', id);
db.prepare('DELETE FROM users WHERE id = ?').run(id);
const { changes } = db.prepare('DELETE FROM users WHERE id = ?').run(id);
```

### After (Drizzle + PostgreSQL):
```typescript
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
const users = await db.select().from(usersTable);
await db.insert(usersTable).values({ name: 'John' });
await db.update(usersTable).set({ name: 'NewName' }).where(eq(usersTable.id, id));
await db.delete(usersTable).where(eq(usersTable.id, id));
const deleted = await db.delete(usersTable).where(eq(usersTable.id, id)).returning();
const changes = deleted.length;
```

---

## COMMON PITFALLS

1. **Forgetting `await`**: All Drizzle queries are async. Missing `await` gives you a Promise object, not results.

2. **Assuming `.get()` semantics**: `db.select()` always returns an array. Use `[first] = await db.select()...` for single rows.

3. **Expecting affected row count**: Insert/update/delete return `void` by default. Use `.returning()` to get data back.

4. **Undefined vs null**: Setting a column to `undefined` is ignored (no-op). Use `null` explicitly to set NULL.

5. **postgres.js prepared statements**: postgres-js uses prepared statements by default. In serverless environments (AWS Lambda, Cloudflare Workers), you may need to configure `{ prepare: false }`.

6. **No `.run()` equivalent**: There's no direct equivalent. Use the query directly (insert/update/delete) or `.execute()` for raw SQL.

---

## Official Docs Links

- PostgreSQL Setup: https://orm.drizzle.team/docs/get-started-postgresql
- Select: https://orm.drizzle.team/docs/select
- Insert: https://orm.drizzle.team/docs/insert
- Update: https://orm.drizzle.team/docs/update
- Delete: https://orm.drizzle.team/docs/delete
- Operators/Filters: https://orm.drizzle.team/docs/operators
- Transactions: https://orm.drizzle.team/docs/transactions
- Raw SQL: https://orm.drizzle.team/docs/sql
