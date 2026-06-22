---
source: Official Drizzle Docs
library: drizzle-orm
package: drizzle-orm/pg-core
topic: PostgreSQL column types
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/column-types/pg
---

# PostgreSQL Column Types in Drizzle

## Numeric Types

| Drizzle | SQL Type | Description |
|---------|----------|-------------|
| `integer()` | `integer` / `int4` | Signed 4-byte integer |
| `smallint()` | `smallint` / `int2` | Signed 2-byte integer |
| `bigint({ mode: 'number' })` | `bigint` / `int8` | Signed 8-byte integer |
| `serial()` | `serial` | Auto-increment 4-byte (use for auto-inc PKs) |
| `bigserial({ mode: 'number' })` | `bigserial` | Auto-increment 8-byte |
| `numeric({ precision, scale })` | `numeric` | Exact decimal |
| `real()` | `real` / `float4` | Single-precision float |
| `doublePrecision()` | `double precision` / `float8` | Double-precision float |
| `boolean()` | `boolean` | True/false |

## String Types

| Drizzle | SQL Type | Notes |
|---------|----------|-------|
| `text()` | `text` | Variable-length, unlimited |
| `varchar({ length: 255 })` | `varchar(n)` | Variable-length with limit |
| `char({ length: 10 })` | `char(n)` | Fixed-length, padded |

## Date/Time Types

```typescript
import { timestamp, date, time, pgTable } from "drizzle-orm/pg-core";

const table = pgTable('table', {
  // Timestamp with/without timezone
  createdAt: timestamp().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }),
  preciseTime: timestamp({ precision: 6 }),

  // Date only
  birthDate: date({ mode: 'date' }),  // returns JS Date
  birthDateStr: date({ mode: 'string' }),  // returns string

  // Time only
  startTime: time(),
  startTimeTz: time({ withTimezone: true }),
});
```

## JSON Types

```typescript
import { json, jsonb, pgTable } from "drizzle-orm/pg-core";

const table = pgTable('table', {
  jsonData: json().$type<{ foo: string }>(),
  jsonBinary: jsonb().$type<string[]>(),
});
```

`jsonb` is recommended for most use cases (binary, indexable, more efficient).

## UUID

```typescript
import { uuid, pgTable } from "drizzle-orm/pg-core";

const table = pgTable('table', {
  id: uuid().defaultRandom().primaryKey(),  // gen_random_uuid()
});
```

## Enums

```typescript
import { pgEnum, pgTable } from "drizzle-orm/pg-core";

export const moodEnum = pgEnum('mood', ['sad', 'ok', 'happy']);

export const table = pgTable('table', {
  mood: moodEnum(),
});
```

## Identity Columns (Preferred over serial)

```typescript
import { pgTable, integer, text } from 'drizzle-orm/pg-core';

export const ingredients = pgTable("ingredients", {
  id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
  name: text().notNull(),
});
```

## Custom Runtime Defaults

```typescript
import { text, pgTable } from "drizzle-orm/pg-core";
import { createId } from '@paralleldrive/cuid2';

const table = pgTable('table', {
  id: text().$defaultFn(() => createId()),
  updatedAt: timestamp().$onUpdate(() => new Date()),
});
```
