---
source: Drizzle ORM Official Docs
library: drizzle-orm
package: drizzle-orm/pg-core
topic: schema-definitions-postgresql
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/column-types/pg
version: v1.0
---

# Drizzle ORM - PostgreSQL Schema Definitions

## Basic Table Definition

```typescript
import { integer, pgTable, varchar, text, timestamp, boolean, uuid } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  age: integer().notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
});
```

---

## Common PostgreSQL Column Types

### Numeric
```typescript
import { integer, smallint, bigint, serial, numeric, real, doublePrecision } from "drizzle-orm/pg-core";

// Auto-increment (prefer generatedAlwaysAsIdentity for new code)
id: serial().primaryKey()

// Identity columns (recommended, requires drizzle-orm@0.32.0+)
id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 })

// Bigint modes
balance: bigint({ mode: 'number' })  // Returns JS number
balance: bigint({ mode: 'bigint' })  // Returns JS BigInt

// Decimal/numeric with precision
price: numeric({ precision: 10, scale: 2 })
price: numeric({ mode: 'number' })  // Returns JS number
```

### String
```typescript
import { text, varchar, char } from "drizzle-orm/pg-core";

name: text()                              // Unlimited length
name: varchar({ length: 255 })            // With max length
code: char({ length: 3 })                 // Fixed length

// With enum constraint (compile-time only)
status: text({ enum: ["active", "inactive"] })
```

### Boolean
```typescript
import { boolean } from "drizzle-orm/pg-core";
isActive: boolean()
```

### UUID
```typescript
import { uuid } from "drizzle-orm/pg-core";

id: uuid().defaultRandom()               // gen_random_uuid()
id: uuid().default('custom-uuid-value')
```

### JSON
```typescript
import { json, jsonb } from "drizzle-orm/pg-core";

// With type inference (compile-time only)
metadata: jsonb().$type<{ foo: string; count: number }>()
tags: jsonb().$type<string[]>()
```

### Timestamps
```typescript
import { timestamp } from "drizzle-orm/pg-core";

createdAt: timestamp().defaultNow()
updatedAt: timestamp({ mode: 'date', withTimezone: true })
updatedAt: timestamp({ mode: 'string' })  // Raw string, no Date mapping

// Precision
createdAt: timestamp({ precision: 6 })
```

### Enums
```typescript
import { pgEnum } from "drizzle-orm/pg-core";

export const moodEnum = pgEnum('mood', ['sad', 'ok', 'happy']);

// In table:
mood: moodEnum()
```

---

## Column Modifiers

```typescript
// NOT NULL
name: text().notNull()

// DEFAULT values
createdAt: timestamp().defaultNow()
role: text().default('user')
uuid: uuid().defaultRandom()
count: integer().default(0)
jsonVal: jsonb().default({})

// UNIQUE
email: varchar({ length: 255 }).unique()

// PRIMARY KEY
id: serial().primaryKey()
id: integer().primaryKey().generatedAlwaysAsIdentity()

// Custom type override
id: serial().$type<UserId>().primaryKey()
```

---

## Runtime Defaults ($defaultFn)

```typescript
import { text, pgTable } from "drizzle-orm/pg-core";
import { createId } from '@paralleldrive/cuid2';

const table = pgTable('table', {
  id: text().$defaultFn(() => createId()),
  updatedAt: timestamp().$onUpdate(() => new Date()),
});
```

---

## Type Inference

```typescript
// Insert type
type NewUser = typeof usersTable.$inferInsert;

// Select type (includes nullability)
type User = typeof usersTable.$inferSelect;
```

---

## Indexes & Constraints

```typescript
import { pgTable, index, uniqueIndex, integer, text } from "drizzle-orm/pg-core";

export const users = pgTable('users', {
  id: integer().primaryKey(),
  email: text().notNull(),
  name: text().notNull(),
}, (table) => [
  index('email_idx').on(table.email),
  uniqueIndex('email_unique').on(table.email),
]);
```
