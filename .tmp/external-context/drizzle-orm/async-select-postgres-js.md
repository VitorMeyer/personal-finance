---
source: Context7 API + Official Drizzle Docs
library: Drizzle ORM
package: drizzle-orm
topic: async select query execution with postgres-js driver
fetched: 2026-06-19T19:30:00Z
official_docs: https://orm.drizzle.team/docs/select
---

# Drizzle ORM: Async Select Queries with postgres-js Driver

## Key Finding: All postgres-js queries are async

With the `postgres-js` driver, **all query execution is async**. Query builders are **thenable** — they implement a `.then()` method, making them directly `await`-able without calling `.execute()`.

## postgres-js Driver Setup

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

// Direct URL connection
const db = drizzle(process.env.DATABASE_URL);

// With config options
const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL,
    ssl: true
  }
});
```

## Select Query Execution — Async Patterns

### Pattern 1: Direct await (query builder is thenable)

```typescript
// ✅ CORRECT for postgres-js — query builder is awaitable
const result = await db.select().from(users);
// result type: { id: number; name: string; age: number | null }[]
```

The query builder returned by `db.select().from(table)` implements the **thenable** interface, so `await` automatically executes the query. No `.execute()` call needed.

### Pattern 2: Explicit .execute() (also works, equivalent)

```typescript
// Also valid — .execute() returns the same Promise
const result = await db.select().from(users).execute();
```

### Pattern 3: Partial select with await

```typescript
const result = await db.select({
  userId: users.id,
  userName: users.name,
}).from(users);
// result type: { userId: number; userName: string }[]

const { userId, userName } = result[0];
```

## .all() / .get() — SQLite-ONLY Methods

**CRITICAL MIGRATION NOTE**: `.all()` and `.get()` are **SQLite-specific synchronous** methods. They do NOT exist on postgres-js query builders.

### SQLite (sync driver like node:sqlite):
```typescript
// SQLite ONLY — these are synchronous methods
const result = db.select().from(users).all();     // returns array
const single = db.select().from(users).get();     // returns single row
const values = db.select().from(users).values();   // returns values
const info = db.select().from(users).run();        // returns run info
```

### postgres-js (async driver):
```typescript
// postgres-js — use await instead of .all()/.get()
const allRows = await db.select().from(users);      // replaces .all()
const firstRow = await db.select().from(users).limit(1); // replaces .get()
```

**Migration pattern:**
```typescript
// BEFORE (SQLite sync):
const users = db.select().from(usersTable).all();
const user = db.select().from(usersTable).get();

// AFTER (postgres-js async):
const users = await db.select().from(usersTable);
const [user] = await db.select().from(usersTable).limit(1);
// OR use relational query API:
const user = await db.query.usersTable.findFirst();
```

## Safe Pattern for Select limit(1) Destructuring

### Option A: Array destructuring with limit(1)

```typescript
// Returns array with 0 or 1 elements — safe destructuring
const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

// user is typed as: { id: number; name: string; age: number | null } | undefined
if (user) {
  console.log(user.name);
}
```

### Option B: findFirst() — Relational Query API (RECOMMENDED)

```typescript
// Automatically adds limit 1, returns single object or undefined
const user = await db.query.users.findFirst({
  where: eq(users.id, userId),
});

// user type: { id: number; name: string; verified: boolean; invitedBy: number | null } | undefined
if (user) {
  console.log(user.name);
}
```

### Option C: findFirst() with relations

```typescript
const user = await db.query.users.findFirst({
  where: eq(users.id, id),
  with: {
    posts: true,
  },
});
```

**Anti-pattern to AVOID:**
```typescript
// ❌ WRONG — result[0] can be undefined if no rows match
const user = (await db.select().from(users).where(eq(users.id, id)))[0];

// ❌ WRONG — destructuring without limit can return unexpected data
const [first, ...rest] = await db.select().from(users);
```

## Insert/Update/Delete Await Semantics

All DML operations are async with postgres-js and return Promises:

### Insert

```typescript
// Single insert — await directly (thenable)
await db.insert(usersTable).values({ name: 'John', age: 30 });

// Insert with returning
const result = await db.insert(usersTable)
  .values({ name: 'John', age: 30 })
  .returning();
// result: { id: number; name: string; age: number }[]

// Insert with specific returning columns
const [inserted] = await db.insert(usersTable)
  .values({ name: 'John', age: 30 })
  .returning({ id: usersTable.id });
```

### Update

```typescript
// Update — await directly
await db.update(usersTable)
  .set({ age: 31 })
  .where(eq(usersTable.email, 'john@example.com'));

// Update with returning
const updated = await db.update(usersTable)
  .set({ age: 31 })
  .where(eq(usersTable.email, 'john@example.com'))
  .returning();
```

### Delete

```typescript
// Delete — await directly
await db.delete(usersTable).where(eq(usersTable.email, 'john@example.com'));

// Delete with returning
const deleted = await db.delete(usersTable)
  .where(eq(usersTable.email, 'john@example.com'))
  .returning();
```

## Migration Checklist: SQLite Sync → postgres-js Async

| SQLite (sync) | postgres-js (async) |
|---|---|
| `db.select().from(t).all()` | `await db.select().from(t)` |
| `db.select().from(t).get()` | `(await db.select().from(t).limit(1))[0]` or `await db.query.t.findFirst()` |
| `db.select().from(t).values()` | N/A (not supported on postgres) |
| `db.select().from(t).run()` | `await db.select().from(t)` (result is array) |
| `db.insert(t).values(v)` (sync) | `await db.insert(t).values(v)` |
| `db.update(t).set(v)` (sync) | `await db.update(t).set(v)` |
| `db.delete(t).where(...)` (sync) | `await db.delete(t).where(...)` |

## TypeScript Strict Mode Notes

With `strict: true` in tsconfig, be aware:

1. **Destructuring limit(1) results**: The element type includes `| undefined` when destructuring arrays:
   ```typescript
   const [user] = await db.select().from(users).limit(1);
   // user: { ... } | undefined — must check before use
   ```

2. **findFirst() returns `{ ... } | undefined`**: Always null-check:
   ```typescript
   const user = await db.query.users.findFirst();
   if (!user) throw new Error('Not found');
   // user is now narrowed to non-undefined
   ```

3. **Returning clause types**: `.returning()` always returns an array, even for single-row operations:
   ```typescript
   const [result] = await db.insert(users).values({...}).returning();
   // result is the inserted row, or undefined if somehow empty
   ```
