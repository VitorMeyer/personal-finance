---
source: Official Drizzle ORM Docs
library: drizzle-orm
package: drizzle-orm/node-postgres
topic: PostgreSQL client setup with node-postgres and postgres.js
fetched: 2026-06-18T00:00:00Z
official_docs: https://orm.drizzle.team/docs/get-started/postgresql-new
---

# PostgreSQL Client Setup (node-postgres & postgres.js)

## Installation

### node-postgres (pg)

```bash
npm i drizzle-orm pg dotenv
npm i -D drizzle-kit tsx @types/pg
```

### postgres.js

```bash
npm i drizzle-orm postgres dotenv
npm i -D drizzle-kit tsx
```

## Client Setup

### Option 1: node-postgres - Simple String URL

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

const db = drizzle(process.env.DATABASE_URL!);
```

### Option 2: node-postgres - With Config Object

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

const db = drizzle({
  connection: {
    connectionString: process.env.DATABASE_URL!,
    ssl: true
  }
});
```

### Option 3: node-postgres - With Existing Pool

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
});
const db = drizzle({ client: pool });
```

### Option 4: postgres.js

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';

const db = drizzle(process.env.DATABASE_URL!);
```

### Option 5: postgres.js - With Config

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL!, { prepare: false });
const db = drizzle(client);
```

## With Schema (for Relational Queries)

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './db/schema';

const db = drizzle(process.env.DATABASE_URL!, { schema });
```

## Environment Variable Setup

Create `.env` file in project root:

```
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
```

## Full Example with CRUD

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { usersTable } from './db/schema';

const db = drizzle(process.env.DATABASE_URL!);

async function main() {
  // Insert
  const user = { name: 'John', age: 30, email: 'john@example.com' };
  await db.insert(usersTable).values(user);

  // Select all
  const users = await db.select().from(usersTable);

  // Update
  await db.update(usersTable)
    .set({ age: 31 })
    .where(eq(usersTable.email, user.email));

  // Delete
  await db.delete(usersTable).where(eq(usersTable.email, user.email));
}
```

## Schema + Config + Client - Complete File Structure

```
project root/
  drizzle/            # Generated migrations
  src/
    db/
      schema.ts       # Table definitions
    index.ts          # Client setup + queries
  .env
  drizzle.config.ts   # Drizzle Kit config
  package.json
  tsconfig.json
```

### src/db/schema.ts

```typescript
import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';

export const usersTable = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  age: integer().notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
});
```

### drizzle.config.ts

```typescript
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

## Common Commands

```bash
# Push schema changes (dev, no migration files)
npx drizzle-kit push

# Generate migration files
npx drizzle-kit generate

# Apply migrations
npx drizzle-kit migrate

# Pull existing database schema
npx drizzle-kit pull

# Open Drizzle Studio
npx drizzle-kit studio
```

## Gotchas

- **node-postgres vs postgres.js**: Use `drizzle-orm/node-postgres` for `pg` package, `drizzle-orm/postgres-js` for `postgres` package - they are NOT interchangeable
- **postgres.js `prepare: false`**: Required for PgBouncer and some connection poolers
- **Connection pooling**: For Next.js, prefer passing a `Pool` instance rather than letting Drizzle create one (avoids connection leaks in serverless)
- **SSL**: For production/cloud databases, enable SSL via `ssl: true` in config or `?sslmode=require` in URL
- **TypeScript**: Install `@types/pg` for node-postgres type support
- **tsx**: Use `npx tsx src/index.ts` to run TypeScript files directly
- **dotenv**: Import `dotenv/config` at top of files that use `process.env`
