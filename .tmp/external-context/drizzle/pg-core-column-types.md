---
source: Official Drizzle ORM Docs
library: drizzle-orm
package: drizzle-orm/pg-core
topic: PostgreSQL column types and schema definition
fetched: 2026-06-18T00:00:00Z
official_docs: https://orm.drizzle.team/docs/column-types/pg
---

# PostgreSQL Column Types (pg-core)

## Basic Schema Example

```typescript
import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';

export const usersTable = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  age: integer().notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
});
```

## Numeric Types

| Type | Aliases | Notes |
|------|---------|-------|
| `integer()` | `int`, `int4` | 4-byte signed integer |
| `smallint()` | `int2` | 2-byte signed integer |
| `bigint({ mode: 'number' })` | `int8` | 8-byte; use `mode: 'number'` for JS number, `mode: 'bigint'` for BigInt |
| `serial()` | `serial4` | Auto-increment 4-byte (use for legacy; prefer identity columns) |
| `bigserial({ mode: 'number' })` | `serial8` | Auto-increment 8-byte |
| `numeric({ precision, scale })` | `decimal` | Exact numeric; `mode: 'number'` or `mode: 'bigint'` |
| `real()` | `float4` | Single precision float |
| `doublePrecision()` | `float8` | Double precision float |

## String Types

```typescript
import { text, varchar, char, pgTable } from 'drizzle-orm/pg-core';

const table = pgTable('table', {
  // Unlimited length
  textField: text(),
  // With enum inference (compile-time only, no runtime check)
  status: text({ enum: ['active', 'inactive'] }),
  // Variable length with max
  username: varchar({ length: 256 }),
  // Fixed length
  code: char({ length: 4 }),
});
```

## Boolean

```typescript
import { boolean } from 'drizzle-orm/pg-core';
isActive: boolean()
```

## UUID

```typescript
import { uuid } from 'drizzle-orm/pg-core';
id: uuid().defaultRandom(),  // uses gen_random_uuid()
id2: uuid().default('a0ee-bc99-9c0b-4ef8-bb6d-6bb9-bd38-0a11')
```

## JSON Types

```typescript
import { json, jsonb } from 'drizzle-orm/pg-core';

// Textual JSON
metadata: json().$type<{ foo: string }>(),
// Binary JSON (preferred for indexing)
data: jsonb().$type<string[]>(),
```

## Timestamp / Date / Time

```typescript
import { timestamp, date, time } from 'drizzle-orm/pg-core';

// Timestamp (mode: 'date' for JS Date, 'string' for raw string)
createdAt: timestamp({ mode: 'date' }).defaultNow(),
updatedAt: timestamp({ mode: 'string', withTimezone: true }),
// With precision
loggedAt: timestamp({ precision: 6, withTimezone: true }),

// Date only
birthDate: date({ mode: 'date' }),

// Time only
startTime: time(),
startTimeTz: time({ withTimezone: true }),
```

## Enum

```typescript
import { pgEnum, pgTable } from 'drizzle-orm/pg-core';

export const moodEnum = pgEnum('mood', ['sad', 'ok', 'happy']);

export const table = pgTable('table', {
  mood: moodEnum(),
});
```

## Identity Columns (Preferred over serial)

```typescript
import { pgTable, integer, text } from 'drizzle-orm/pg-core';

export const ingredients = pgTable('ingredients', {
  id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
  name: text().notNull(),
  description: text(),
});
```

- `generatedAlwaysAsIdentity()` - database always generates value; manual insert requires OVERRIDING SYSTEM VALUE
- `generatedByDefaultAsIdentity()` - database generates by default but allows manual values

## Default Values

```typescript
import { sql } from 'drizzle-orm';
import { integer, uuid, text, timestamp } from 'drizzle-orm/pg-core';

const table = pgTable('table', {
  // Static default
  status: integer().default(42),
  // SQL expression default
  score: integer().default(sql`'42'::integer`),
  // UUID random
  id: uuid().defaultRandom(),
  // Runtime default (only affects drizzle-orm, not drizzle-kit)
  cuid: text().$defaultFn(() => createId()),
  // Auto-update on row update
  updatedAt: timestamp({ mode: 'date', precision: 3 }).$onUpdate(() => new Date()),
});
```

## Column Modifiers

```typescript
.notNull()     // NOT NULL constraint
.unique()      // UNIQUE constraint
.primaryKey()  // PRIMARY KEY
.$type<T>()    // Custom TypeScript type override
.$defaultFn()  // Runtime default generator
.$onUpdateFn() // Runtime update value generator
```

## pg-core vs sqlite-core Key Differences

| Feature | pg-core | sqlite-core |
|---------|---------|-------------|
| Table creator | `pgTable()` | `sqliteTable()` |
| Auto-increment | `serial()` / `generatedAlwaysAsIdentity()` | `integer().primaryKey({ autoIncrement: true })` |
| UUID | `uuid()` native | `text()` with manual handling |
| JSON | `json()` / `jsonb()` native | `text()` with JSON.parse/stringify |
| Enum | `pgEnum()` native | `text({ enum: [...] })` (no DB-level enum) |
| Timestamp | `timestamp()` native | `integer()` (Unix) or `text()` (ISO string) |
| Boolean | `boolean()` native | `integer()` (0/1) |

## Gotchas

- **`text({ enum: [...] })`** only provides compile-time type inference; it does NOT enforce values at the DB level
- **`bigint({ mode: 'number' })`** loses precision above 2^53
- **`timestamp({ mode: 'string' })`** does NO timezone conversion; raw string from DB
- **Identity columns** require drizzle-orm >= 0.32.0 and drizzle-kit >= 0.23.0
- **`$defaultFn()`** only works at runtime in drizzle-orm, does NOT affect drizzle-kit migrations
- **Column names** default to TypeScript key names; use alias syntax `columnName('db_name')` for custom DB names
