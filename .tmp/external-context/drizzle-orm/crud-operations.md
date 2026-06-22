---
source: Context7 API
library: drizzle-orm
package: drizzle-orm
topic: async CRUD operations
fetched: 2026-06-19T12:00:00Z
official_docs: https://orm.drizzle.team/docs/select
---

## Drizzle ORM Async CRUD Operations (PostgreSQL)

All Drizzle query methods return Promises — always `await` them.

### INSERT

```typescript
import { usersTable } from './db/schema';

// Single insert
const user: typeof usersTable.$inferInsert = {
  name: 'John',
  age: 30,
  email: 'john@example.com',
};
await db.insert(usersTable).values(user);

// Bulk insert
await db.insert(usersTable).values([
  { name: 'John', age: 30, email: 'john@example.com' },
  { name: 'Jane', age: 25, email: 'jane@example.com' },
]);

// Insert with RETURNING
const [inserted] = await db.insert(usersTable).values(user).returning();
```

### SELECT

```typescript
import { eq } from 'drizzle-orm';

// Select all
const users = await db.select().from(usersTable);

// Select with where
const john = await db.select().from(usersTable).where(eq(usersTable.email, 'john@example.com'));

// Select specific columns
const names = await db.select({ name: usersTable.name }).from(usersTable);
```

### UPDATE

```typescript
import { eq } from 'drizzle-orm';

await db.update(usersTable)
  .set({ age: 31 })
  .where(eq(usersTable.email, 'john@example.com'));
```

### DELETE

```typescript
import { eq } from 'drizzle-orm';

await db.delete(usersTable).where(eq(usersTable.email, 'john@example.com'));
```

### TRANSACTIONS

```typescript
await db.transaction(async (tx) => {
  const [account] = await tx.select({ balance: accounts.balance })
    .from(accounts)
    .where(eq(accounts.name, 'Dan'));

  await tx.update(accounts)
    .set({ balance: sql`${accounts.balance} - 100.00` })
    .where(eq(accounts.name, 'Dan'));

  await tx.update(accounts)
    .set({ balance: sql`${accounts.balance} + 100.00` })
    .where(eq(accounts.name, 'Andrew'));
});
```
