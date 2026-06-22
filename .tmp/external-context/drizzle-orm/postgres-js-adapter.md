---
source: Official Drizzle ORM Docs
library: drizzle-orm
package: drizzle-orm/postgres-js
topic: postgres-js adapter, raw SQL execute, test database setup
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/get-started-postgresql
---

# Drizzle ORM - postgres.js Adapter

## Installation

```bash
npm i drizzle-orm postgres
npm i -D drizzle-kit
```

## Connection Setup

### Simple - URL string

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

const db = drizzle(process.env.DATABASE_URL!);
```

### With postgres.js options

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL!,
    ssl: true
  }
});
```

### With existing postgres.js client

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const queryClient = postgres(process.env.DATABASE_URL!, {
  prepare: false  // Disable prepared statements
});

const db = drizzle({ client: queryClient });
```

### With prepare: false (for PgBouncer/AWS)

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

// Pass postgres options through drizzle
const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL!,
  },
  // postgres.js specific options
  prepare: false
});
```

## Raw SQL Execution

### `db.execute()` - Execute raw SQL

```typescript
import { sql } from 'drizzle-orm';

// Using sql template (safe, parameterized)
const result = await db.execute(sql`select 1`);

// Using raw string
const result = await db.execute('select 1');
```

### TRUNCATE CASCADE with Drizzle

```typescript
import { sql } from 'drizzle-orm';

// Parameterized (safe)
await db.execute(sql`TRUNCATE TABLE ${usersTable} CASCADE`);

// Multiple tables
await db.execute(sql`TRUNCATE TABLE ${usersTable}, ${accountsTable} CASCADE`);

// Raw string (for dynamic table names in test utilities)
await db.execute(sql`TRUNCATE TABLE users, accounts, sessions CASCADE`);

// Using sql.raw() for unescaped identifiers
await db.execute(sql`TRUNCATE TABLE ${sql.raw('users')} CASCADE`);
```

### `sql` Template Features

```typescript
import { sql } from 'drizzle-orm';

// sql<T> for type casting
const result: { lowerName: string }[] = await db.select({
  lowerName: sql<string>`lower(${usersTable.name})`
}).from(usersTable);

// sql.raw() for unescaped values
await db.execute(sql`select * from ${usersTable} where id = ${sql.raw('12')}`);

// sql.join() for dynamic SQL chunks
const chunks: SQL[] = [];
chunks.push(sql`select * from users`);
const finalSql = sql.join(chunks, sql.raw(' '));
await db.execute(finalSql);
```

## Test Database Setup Pattern

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { sql } from 'drizzle-orm';
import * as schema from './schema';

// Test utility setup
const queryClient = postgres(process.env.DATABASE_URL!, {
  prepare: false  // Required for some test environments
});

const db = drizzle({ client: queryClient, schema });

// Reset function for tests
export async function resetDatabase() {
  await db.execute(sql`TRUNCATE TABLE users, accounts, sessions CASCADE`);
}

// Cleanup function
export async function closeDatabase() {
  await queryClient.end();
}
```

### Full Vitest Setup Example

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import * as schema from './schema';

let queryClient: ReturnType<typeof postgres>;
let db: ReturnType<typeof drizzle<typeof schema>>;

beforeAll(() => {
  queryClient = postgres(process.env.DATABASE_URL!, { prepare: false });
  db = drizzle({ client: queryClient, schema });
});

afterAll(async () => {
  await queryClient.end();
});

beforeEach(async () => {
  // Get all table names from schema
  const tables = Object.values(schema);
  // Truncate all tables
  for (const table of tables) {
    await db.execute(sql`TRUNCATE TABLE ${table} CASCADE`);
  }
});
```

## Key Differences from node-postgres

| Feature | postgres.js | node-postgres |
|---------|-------------|---------------|
| Prepared statements | Default: ON | Default: OFF |
| Pooling | Built-in | Via pg.Pool |
| `prepare: false` | Supported | N/A |
| Connection close | `sql.end()` | `pool.end()` |
| Tagged templates | `sql\`...\`` | N/A |

## Important Notes

- **`prepare: false`**: Required for PgBouncer, AWS RDS Data API, and some connection poolers
- **Connection closing**: Use `queryClient.end()` to close postgres.js connections, NOT `db` directly
- **Schema passing**: Pass schema to `drizzle()` for type-safe relational queries
- **`sql` import**: Always import `sql` from `drizzle-orm` for parameterized raw queries
- **TRUNCATE CASCADE**: Use `sql` template for safe parameterization, `sql.raw()` only for trusted identifiers
