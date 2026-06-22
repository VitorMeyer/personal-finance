---
source: Context7 API
library: drizzle-orm
package: drizzle-orm/postgres-js
topic: postgres-js driver setup and configuration
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/get-started-postgresql
---

# Drizzle ORM - postgres-js Driver Setup

## Basic Setup

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const queryClient = postgres(process.env.DATABASE_URL);
const db = drizzle({ client: queryClient });

const result = await db.execute('select 1');
```

## Connection String Shortcut

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

const db = drizzle(process.env.DATABASE_URL);
```

## Disable Prepared Statements (for connection pooling)

When using Supabase connection pooling with 'Transaction' pool mode, disable prepared statements:

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// Disable prefetch as it is not supported for "Transaction" pool mode
const client = postgres(process.env.DATABASE_URL, { prepare: false });
const db = drizzle({ client });
```

## Key Differences from SQLite Drivers

- **postgres-js is async**: All queries return Promises, must use `await`
- **No sync methods**: Unlike better-sqlite3, no `.run()`, `.get()`, `.all()`, `.values()` sync methods
- **Connection pooling**: postgres-js manages connections automatically
- **Prepared statements**: Enabled by default, disable with `{ prepare: false }` for PgBouncer/Supabase

## postgres vs node-postgres

Drizzle supports two PostgreSQL drivers:

1. **postgres-js** (`postgres` package):
   - Modern, promise-based
   - Uses prepared statements by default
   - Better TypeScript support
   - Import: `drizzle-orm/postgres-js`

2. **node-postgres** (`pg` package):
   - Traditional, callback-based (wrapped by Drizzle)
   - Can use `pg-native` for ~10% speed boost
   - Import: `drizzle-orm/node-postgres`
