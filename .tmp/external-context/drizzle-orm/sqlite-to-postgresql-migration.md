---
source: Context7 API
library: drizzle-orm
package: drizzle-orm
topic: SQLite to PostgreSQL migration guide
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/get-started-postgresql
---

# Drizzle ORM - SQLite to PostgreSQL Migration Guide

## Key Difference: Sync vs Async

### SQLite (better-sqlite3) - SYNC API
```typescript
import { drizzle } from 'drizzle-orm/better-sqlite3';

const db = drizzle(process.env.DB_FILE_NAME);

// All operations are synchronous
const result = db.select().from(users).all();     // Returns array
const user = db.select().from(users).get();       // Returns single row
const values = db.select().from(users).values();  // Returns values
const info = db.select().from(users).run();       // Returns run info
```

### PostgreSQL (postgres-js) - ASYNC API
```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL);
const db = drizzle({ client });

// All operations are async - MUST await
const users = await db.select().from(users);      // Returns array (no .all() needed)
const [user] = await db.select().from(users).limit(1);  // Get single row
```

## Method Mapping Table

| SQLite (Sync) | PostgreSQL (Async) | Notes |
|---------------|-------------------|-------|
| `.all()` | `await db.select().from(t)` | Returns array directly |
| `.get()` | `const [row] = await db.select().from(t).limit(1)` | Destructure array |
| `.values()` | `await db.select().from(t)` | Returns array of objects |
| `.run()` | `await db.insert(t).values(...)` | No direct equivalent |
| `db.insert(t).values(...).run()` | `await db.insert(t).values(...)` | Just await |
| `db.update(t).set(...).run()` | `await db.update(t).set(...)` | Just await |
| `db.delete(t).where(...).run()` | `await db.delete(t).where(...)` | Just await |

## Common Migration Patterns

### Pattern 1: Insert Operation

**Before (SQLite sync):**
```typescript
db.insert(usersTable).values({ name: 'John' }).run();
```

**After (PostgreSQL async):**
```typescript
await db.insert(usersTable).values({ name: 'John' });
```

### Pattern 2: Select All

**Before (SQLite sync):**
```typescript
const users = db.select().from(usersTable).all();
```

**After (PostgreSQL async):**
```typescript
const users = await db.select().from(usersTable);
```

### Pattern 3: Select Single Row

**Before (SQLite sync):**
```typescript
const user = db.select().from(usersTable).where(eq(usersTable.id, 1)).get();
```

**After (PostgreSQL async) - Option A:**
```typescript
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, 1)).limit(1);
```

**After (PostgreSQL async) - Option B:**
```typescript
const user = await db.query.usersTable.findFirst({
  where: eq(usersTable.id, 1),
});
```

### Pattern 4: Update

**Before (SQLite sync):**
```typescript
db.update(usersTable).set({ age: 31 }).where(eq(usersTable.id, 1)).run();
```

**After (PostgreSQL async):**
```typescript
await db.update(usersTable).set({ age: 31 }).where(eq(usersTable.id, 1));
```

### Pattern 5: Delete

**Before (SQLite sync):**
```typescript
db.delete(usersTable).where(eq(usersTable.id, 1)).run();
```

**After (PostgreSQL async):**
```typescript
await db.delete(usersTable).where(eq(usersTable.id, 1));
```

## Test Migration Example

**Before (SQLite test):**
```typescript
test('creates user', () => {
  const db = drizzle(sqliteDb);
  db.insert(usersTable).values({ name: 'John', age: 30 }).run();
  const user = db.select().from(usersTable).get();
  expect(user.name).toBe('John');
});
```

**After (PostgreSQL test):**
```typescript
test('creates user', async () => {
  const db = drizzle(postgresClient);
  await db.insert(usersTable).values({ name: 'John', age: 30 });
  const [user] = await db.select().from(usersTable).limit(1);
  expect(user.name).toBe('John');
});
```

## Important Notes

1. **Every query needs `await`**: With PostgreSQL, forgetting `await` will return a Promise object, not the result
2. **No `.run()`, `.get()`, `.all()`, `.values()`**: These are SQLite-specific sync methods
3. **`select()` returns array**: No need for `.all()` - just `await db.select().from(t)`
4. **Single row pattern**: Use `const [row] = await ...limit(1)` or `findFirst()`
5. **Error handling**: Async operations can throw - use try/catch in tests
