---
source: Context7 API
library: drizzle-orm
package: drizzle-orm
topic: select limit(1) destructuring and findFirst
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/select
---

# Drizzle ORM - Select limit(1) and Destructuring Patterns

## Problem: Getting a Single Row

With SQLite sync API, you might use `.get()` to get a single row:
```typescript
// SQLite sync - DOES NOT work with PostgreSQL
const user = db.select().from(usersTable).where(eq(usersTable.id, 1)).get();
```

With PostgreSQL async, use these patterns instead:

## Pattern 1: Array Destructuring with limit(1)

```typescript
// Returns array, destructure first element
const [user] = await db.select().from(usersTable).where(eq(usersTable.id, 1)).limit(1);

// user is typed as { id: number; name: string; ... } | undefined
if (user) {
  console.log(user.name);
}
```

## Pattern 2: findFirst() (Relational Query API)

```typescript
// Using relational query API - adds LIMIT 1 automatically
const user = await db.query.users.findFirst({
  where: eq(usersTable.id, 1),
});

// user is typed as { id: number; name: string; ... } | undefined
if (user) {
  console.log(user.name);
}
```

## Pattern 3: Access First Element

```typescript
// Get all results, access first
const users = await db.select().from(usersTable).where(eq(usersTable.id, 1)).limit(1);
const user = users[0]; // typed as { id: number; name: string; ... } | undefined
```

## Comparison Table

| Pattern | Code | Return Type |
|---------|------|-------------|
| SQLite .get() | `db.select().from(t).get()` | Single object or undefined |
| PostgreSQL destructuring | `const [row] = await db.select().from(t).limit(1)` | Single object or undefined |
| PostgreSQL findFirst() | `await db.query.t.findFirst()` | Single object or undefined |
| PostgreSQL array access | `(await db.select().from(t).limit(1))[0]` | Single object or undefined |

## findFirst() with Conditions

```typescript
// With where clause
const user = await db.query.users.findFirst({
  where: eq(usersTable.email, 'john@example.com'),
});

// With columns selection
const user = await db.query.users.findFirst({
  columns: {
    id: true,
    name: true,
  },
});

// With relations
const userWithPosts = await db.query.users.findFirst({
  with: {
    posts: true,
  },
});
```

## Pagination with limit/offset

```typescript
// Get first 10 users
const users = await db.select().from(usersTable).limit(10);

// Get users 11-20 (pagination)
const page2 = await db.select().from(usersTable).limit(10).offset(10);
```

## TypeScript Types

```typescript
// select() returns an array type
const users = await db.select().from(usersTable);
// Type: { id: number; name: string; age: number; email: string; phone: string | null; }[]

// Destructured limit(1) returns single item or undefined
const [user] = await db.select().from(usersTable).limit(1);
// Type: { id: number; name: string; age: number; email: string; phone: string | null; } | undefined
```
