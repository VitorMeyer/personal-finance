---
source: Context7 API
library: drizzle-orm
package: drizzle-orm
topic: async CRUD patterns with await
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/select
---

# Drizzle ORM - Async CRUD Patterns (PostgreSQL)

**CRITICAL**: With PostgreSQL drivers (postgres-js, node-postgres), ALL queries are async and MUST be awaited.

## Insert

```typescript
import { usersTable } from './db/schema';

// Single insert - MUST await
await db.insert(usersTable).values({
  name: 'John',
  age: 30,
  email: 'john@example.com',
});

// With type inference
const user: typeof usersTable.$inferInsert = {
  name: 'John',
  age: 30,
  email: 'john@example.com',
};
await db.insert(usersTable).values(user);
```

## Select

```typescript
// Select all - returns array
const users = await db.select().from(usersTable);
// Type: { id: number; name: string; age: number; email: string; phone: string | null; }[]

// Select with where
import { eq } from 'drizzle-orm';
const user = await db.select().from(usersTable).where(eq(usersTable.email, 'john@example.com'));
```

## Update

```typescript
import { eq } from 'drizzle-orm';

// MUST await
await db
  .update(usersTable)
  .set({ age: 31 })
  .where(eq(usersTable.email, 'john@example.com'));
```

## Delete

```typescript
import { eq } from 'drizzle-orm';

// MUST await
await db.delete(usersTable).where(eq(usersTable.email, 'john@example.com'));
```

## Complete CRUD Example

```typescript
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { usersTable } from './db/schema';

async function main() {
  const client = postgres(process.env.DATABASE_URL);
  const db = drizzle({ client });

  // INSERT
  const user: typeof usersTable.$inferInsert = {
    name: 'John',
    age: 30,
    email: 'john@example.com',
  };
  await db.insert(usersTable).values(user);
  console.log('User created!');

  // SELECT
  const users = await db.select().from(usersTable);
  console.log('All users:', users);

  // UPDATE
  await db
    .update(usersTable)
    .set({ age: 31 })
    .where(eq(usersTable.email, user.email));
  console.log('User updated!');

  // DELETE
  await db.delete(usersTable).where(eq(usersTable.email, user.email));
  console.log('User deleted!');
}

main();
```

## Migration from SQLite Sync API

**WRONG (SQLite sync patterns):**
```typescript
// These DO NOT work with PostgreSQL - NO sync methods
db.insert(usersTable).values(user).run();        // WRONG
db.select().from(usersTable).get();               // WRONG
db.select().from(usersTable).all();               // WRONG
```

**CORRECT (PostgreSQL async patterns):**
```typescript
// Always await with PostgreSQL
await db.insert(usersTable).values(user);         // CORRECT
const result = await db.select().from(usersTable); // CORRECT (returns array)
const [first] = await db.select().from(usersTable).limit(1); // CORRECT
```
