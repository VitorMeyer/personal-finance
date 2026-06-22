---
source: Context7 API + Official Drizzle Docs
library: Drizzle ORM
package: drizzle-orm
topic: query builder thenable/awaitable semantics
fetched: 2026-06-19T19:30:00Z
official_docs: https://orm.drizzle.team/docs/goodies
---

# Drizzle ORM: Query Builder Thenable Semantics

## Core Concept: Query Builders are Thenable

Drizzle query builders implement the **thenable** interface (`.then()` method), which means:
- They can be directly `await`-ed
- `await` triggers query execution and returns results
- `.execute()` is optional — it does the same thing

## Thenable Behavior by Operation

### Select — Thenable ✅

```typescript
// Direct await — query executes automatically
const users = await db.select().from(usersTable);

// Equivalent with explicit execute
const users = await db.select().from(usersTable).execute();

// Works with all chain methods
const result = await db
  .select({ id: users.id, name: users.name })
  .from(users)
  .where(eq(users.name, 'Dan'))
  .limit(10)
  .orderBy(users.id);
```

### Insert — Thenable ✅

```typescript
// Direct await
await db.insert(usersTable).values({ name: 'John' });

// With returning
const result = await db.insert(usersTable)
  .values({ name: 'John' })
  .returning();
```

### Update — Thenable ✅

```typescript
// Direct await
await db.update(usersTable)
  .set({ name: 'Mr. Dan' })
  .where(eq(usersTable.name, 'Dan'));

// With returning
const result = await db.update(usersTable)
  .set({ name: 'Mr. Dan' })
  .where(eq(usersTable.name, 'Dan'))
  .returning();
```

### Delete — Thenable ✅

```typescript
// Direct await
await db.delete(usersTable).where(eq(usersTable.name, 'Dan'));

// With returning
const result = await db.delete(usersTable)
  .where(eq(usersTable.name, 'Dan'))
  .returning();
```

## Standalone QueryBuilder (not thenable)

The standalone `QueryBuilder` from `drizzle-orm/pg-core` is for building SQL without execution:

```typescript
import { QueryBuilder } from 'drizzle-orm/pg-core';

const qb = new QueryBuilder();

// This builds SQL only — NOT thenable, NOT awaitable
const query = qb.select().from(users).where(eq(users.name, 'Dan'));
const { sql, params } = query.toSQL();
```

**Important**: The standalone `QueryBuilder` is NOT the same as `db.select()`. The standalone builder generates SQL strings without executing. Only queries created via `db` instance are thenable.

## Iterator Pattern (for large result sets)

```typescript
const iterator = await db.select().from(users).iterator();

for await (const row of iterator) {
  console.log(row);
}
```

## Relational Query API — Also Thenable

```typescript
// findMany — returns array
const users = await db.query.users.findMany();

// findFirst — returns single or undefined
const user = await db.query.users.findFirst({
  where: eq(users.id, 42),
  with: { posts: true },
});

// With prepared statements
const prepared = db.query.users.findMany({
  with: { posts: { limit: sql.placeholder("limit") } },
}).prepare("query_name");

const result = await prepared.execute({ limit: 1 });
```

## toSQL() — Inspect Without Executing

```typescript
// Relational queries
const query = db.query.usersTable.findFirst().toSQL();

// Standard select
const query = db.select().from(users).where(eq(users.id, 1)).toSQL();
// { sql: '...', params: [...] }
```
