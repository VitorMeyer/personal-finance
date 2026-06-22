---
source: Drizzle ORM Official Docs
library: drizzle-orm
package: drizzle-orm
topic: query-patterns-async-data-access
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/select
version: v1.0
---

# Drizzle ORM - Query Patterns (Async Data Access)

## SELECT Queries

### Basic Select
```typescript
import { db } from './db';
import { users } from './schema';

// All rows, all columns
const allUsers = await db.select().from(users);
// Type: { id: number; name: string; email: string; }[]

// Specific columns
const result = await db.select({
  id: users.id,
  name: users.name,
}).from(users);

// Distinct
const unique = await db.selectDistinct().from(users);
```

### Filtering (WHERE)
```typescript
import { eq, lt, gte, ne, and, or, ilike, inArray, isNull } from 'drizzle-orm';

// Single condition
await db.select().from(users).where(eq(users.id, 42));
await db.select().from(users).where(ilike(users.name, '%john%'));

// Multiple conditions
await db.select().from(users).where(
  and(
    eq(users.role, 'admin'),
    gte(users.age, 18)
  )
);

// OR conditions
await db.select().from(users).where(
  or(
    eq(users.role, 'admin'),
    eq(users.role, 'moderator')
  )
);

// IN clause
await db.select().from(users).where(
  inArray(users.id, [1, 2, 3])
);
```

### Ordering & Pagination
```typescript
import { asc, desc } from 'drizzle-orm';

// Order by
await db.select().from(users).orderBy(desc(users.createdAt));

// Limit & Offset (pagination)
await db.select().from(users)
  .orderBy(asc(users.id))
  .limit(10)
  .offset(20);

// Cursor-based pagination
await db.select().from(users)
  .where(gt(users.id, lastCursorId))
  .limit(10)
  .orderBy(asc(users.id));
```

### Conditional Filtering
```typescript
const searchUsers = async (filters: { name?: string; role?: string }) => {
  return db.select().from(users).where(
    and(
      filters.name ? ilike(users.name, `%${filters.name}%`) : undefined,
      filters.role ? eq(users.role, filters.role) : undefined,
    )
  );
};
```

---

## INSERT

```typescript
// Single row
await db.insert(users).values({ name: 'John', email: 'john@example.com' });

// Multiple rows
await db.insert(users).values([
  { name: 'John', email: 'john@example.com' },
  { name: 'Jane', email: 'jane@example.com' },
]);

// With RETURNING
const inserted = await db.insert(users)
  .values({ name: 'John', email: 'john@example.com' })
  .returning();
// Returns: { id: number; name: string; email: string }[]

// Partial return
const result = await db.insert(users)
  .values({ name: 'John' })
  .returning({ insertedId: users.id });

// Upsert (ON CONFLICT DO UPDATE)
await db.insert(users)
  .values({ id: 1, name: 'John' })
  .onConflictDoUpdate({
    target: users.email,
    set: { name: 'Updated John' }
  });

// ON CONFLICT DO NOTHING
await db.insert(users)
  .values({ id: 1, name: 'John' })
  .onConflictDoNothing();

// Type-safe insert
type NewUser = typeof users.$inferInsert;
const insertUser = async (user: NewUser) => {
  return db.insert(users).values(user);
};
```

---

## UPDATE

```typescript
import { eq } from 'drizzle-orm';

await db.update(users)
  .set({ name: 'Updated Name' })
  .where(eq(users.id, 1));

// With RETURNING
const updated = await db.update(users)
  .set({ name: 'New Name' })
  .where(eq(users.id, 1))
  .returning();
```

---

## DELETE

```typescript
import { eq } from 'drizzle-orm';

await db.delete(users).where(eq(users.id, 1));

// With RETURNING
const deleted = await db.delete(users)
  .where(eq(users.id, 1))
  .returning();
```

---

## JOINs

```typescript
import { eq } from 'drizzle-orm';

// Inner join
await db.select()
  .from(users)
  .innerJoin(posts, eq(users.id, posts.authorId));

// Left join
await db.select({
  userName: users.name,
  postTitle: posts.title,
})
  .from(users)
  .leftJoin(posts, eq(users.id, posts.authorId));
```

---

## Transactions

```typescript
await db.transaction(async (tx) => {
  await tx.update(accounts)
    .set({ balance: sql`${accounts.balance} - 100` })
    .where(eq(users.name, 'Dan'));

  await tx.update(accounts)
    .set({ balance: sql`${accounts.balance} + 100` })
    .where(eq(users.name, 'Andrew'));
});

// With config
await db.transaction(async (tx) => {
  // ...queries
}, {
  isolationLevel: 'read committed',
  accessMode: 'read write',
});

// Rollback
await db.transaction(async (tx) => {
  const [account] = await tx.select().from(accounts).where(eq(users.name, 'Dan'));
  if (account.balance < 100) {
    tx.rollback();
  }
  // ...proceed
});

// Nested (savepoints)
await db.transaction(async (tx) => {
  // outer transaction
  await tx.transaction(async (tx2) => {
    // inner savepoint
  });
});
```

---

## Aggregations

```typescript
import { count, sum, avg, max, min } from 'drizzle-orm';

// Count
const countResult = await db.select({ value: count() }).from(users);
const countResult = await db.$count(users);  // Shortcut

// With groupBy
await db.select({
  role: users.role,
  count: sql<number>`cast(count(${users.id}) as int)`,
})
  .from(users)
  .groupBy(users.role)
  .having(({ count }) => gt(count, 1));
```

---

## Async Patterns for Next.js Server Components

```typescript
// Server Component (async)
export default async function UsersPage() {
  const usersList = await db.select().from(users);
  return <UserList users={usersList} />;
}

// Server Action
'use server'
export async function createUser(formData: FormData) {
  const name = formData.get('name') as string;
  await db.insert(users).values({ name });
  revalidatePath('/users');
}
```
