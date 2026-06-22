---
source: Context7 API + Official Drizzle ORM Docs
library: drizzle-orm
package: drizzle-orm/postgres-js
topic: PostgreSQL async query patterns vs SQLite synchronous APIs
fetched: 2026-06-19T00:00:00Z
official_docs: https://orm.drizzle.team/docs/select
tech_stack: Next.js TypeScript with postgres-js driver
---

# Drizzle ORM: PostgreSQL/postgres-js Async Query Patterns

## Key Difference: SQLite vs PostgreSQL

**SQLite (synchronous)**: Uses `.all()`, `.get()`, `.run()` methods
**PostgreSQL (async)**: Uses `await` directly on queries - no terminal methods needed

---

## 1. SELECT - Fetching Arrays of Rows

### SQLite Style (Synchronous)
```typescript
const allUsers = db.select().from(users).all();  // Returns array synchronously
```

### PostgreSQL Style (Async/Await)
```typescript
// Returns User[] directly - no .all() needed
const allUsers = await db.select().from(users);

// With filters
const activeUsers = await db.select().from(users).where(eq(users.isActive, true));

// With partial selection
const userNames = await db.select({
  id: users.id,
  name: users.name,
}).from(users);
```

---

## 2. SELECT Single Row - `.limit(1)` + Destructuring

### SQLite Style (Synchronous)
```typescript
const user = db.select().from(users).where(eq(users.id, 42)).get();  // Returns single row or undefined
```

### PostgreSQL Style (Async/Await)
```typescript
// Option 1: .limit(1) returns array, destructure first element
const [user] = await db.select().from(users).where(eq(users.id, 42)).limit(1);

// Option 2: If you know it exists
const users = await db.select().from(users).where(eq(users.id, 42)).limit(1);
const user = users[0];  // User | undefined

// Option 3: With partial selection
const [user] = await db.select({
  id: users.id,
  name: users.name,
}).from(users).where(eq(users.id, 42)).limit(1);
```

**Important**: PostgreSQL always returns arrays. Use `.limit(1)` + array destructuring `[user]` for single rows.

---

## 3. INSERT Operations

### Basic Insert (No Return)
```typescript
// Fire-and-forget insert
await db.insert(users).values({
  name: 'John Doe',
  email: 'john@example.com',
});
```

### Insert with RETURNING (PostgreSQL/SQLite)
```typescript
// Returns the inserted row(s)
const newUser = await db.insert(users).values({
  name: 'John Doe',
  email: 'john@example.com',
}).returning();

// Partial return
const [{ insertedId }] = await db.insert(users).values({
  name: 'John Doe',
  email: 'john@example.com',
}).returning({ insertedId: users.id });
```

### Insert Multiple Rows
```typescript
const newUsers = await db.insert(users).values([
  { name: 'Alice', email: 'alice@example.com' },
  { name: 'Bob', email: 'bob@example.com' },
]).returning();
```

### Upsert (ON CONFLICT DO UPDATE)
```typescript
const upsertedUser = await db.insert(users)
  .values({
    email: 'john@example.com',
    name: 'John Doe',
  })
  .onConflictDoUpdate({
    target: users.email,
    set: { name: 'John Updated' },
  })
  .returning();
```

---

## 4. UPDATE Operations

### Basic Update (No Return)
```typescript
await db.update(users)
  .set({ name: 'Mr. Dan' })
  .where(eq(users.name, 'Dan'));
```

### Update with RETURNING
```typescript
const updatedUsers = await db.update(users)
  .set({ name: 'Mr. Dan' })
  .where(eq(users.name, 'Dan'))
  .returning();

// Partial return
const [{ updatedId }] = await db.update(users)
  .set({ name: 'Mr. Dan' })
  .where(eq(users.name, 'Dan'))
  .returning({ updatedId: users.id });
```

### Update with SQL Expressions
```typescript
await db.update(users)
  .set({ updatedAt: sql`NOW()` })
  .where(eq(users.name, 'Dan'));
```

---

## 5. DELETE Operations

### Basic Delete (No Return)
```typescript
await db.delete(users).where(eq(users.id, 1));
```

### Delete with RETURNING
```typescript
const deletedUsers = await db.delete(users)
  .where(eq(users.isActive, false))
  .returning();

// Partial return
const [{ deletedId }] = await db.delete(users)
  .where(eq(users.id, 1))
  .returning({ deletedId: users.id });
```

### Delete Multiple by IDs
```typescript
await db.delete(users).where(inArray(users.id, [1, 2, 3]));
```

---

## 6. postgres-js Connection Setup

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Basic connection
const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

// With schema for relational queries
const db = drizzle(client, { schema });

// With logging
const db = drizzle(client, { schema, logger: true });
```

---

## 7. Quick Reference: SQLite → PostgreSQL Conversion

| SQLite Pattern | PostgreSQL Equivalent |
|---------------|----------------------|
| `db.select().from(t).all()` | `await db.select().from(t)` |
| `db.select().from(t).where(...).get()` | `(await db.select().from(t).where(...).limit(1))[0]` |
| `db.insert(t).values({...}).run()` | `await db.insert(t).values({...})` |
| `db.update(t).set({...}).where(...).run()` | `await db.update(t).set({...}).where(...)` |
| `db.delete(t).where(...).run()` | `await db.delete(t).where(...)` |

---

## 8. Common Patterns for Next.js Server Components

```typescript
// lib/db/data-access.ts patterns

// Fetch all rows
export async function getAllUsers() {
  return await db.select().from(users);
}

// Fetch single row by ID
export async function getUserById(id: number) {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return user;  // User | undefined
}

// Create and return
export async function createUser(data: NewUser) {
  const [user] = await db.insert(users).values(data).returning();
  return user;
}

// Update and return
export async function updateUser(id: number, data: Partial<User>) {
  const [user] = await db.update(users)
    .set(data)
    .where(eq(users.id, id))
    .returning();
  return user;
}

// Delete and return deleted
export async function deleteUser(id: number) {
  const [user] = await db.delete(users)
    .where(eq(users.id, id))
    .returning();
  return user;
}
```

---

## 9. Type Inference

```typescript
type User = typeof users.$inferSelect;   // Type for SELECT results
type NewUser = typeof users.$inferInsert; // Type for INSERT values

// Usage
const insertUser = async (user: NewUser) => {
  return db.insert(users).values(user);
}
```

---

## Official Documentation Links

- **Select**: https://orm.drizzle.team/docs/select
- **Insert**: https://orm.drizzle.team/docs/insert
- **Update**: https://orm.drizzle.team/docs/update
- **Delete**: https://orm.drizzle.team/docs/delete
- **PostgreSQL Setup**: https://orm.drizzle.team/docs/get-started-postgresql
