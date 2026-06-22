---
source: Official Drizzle Docs
library: drizzle-orm
package: drizzle-orm
topic: PostgreSQL setup and configuration
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/get-started-postgresql
---

# Drizzle ORM - PostgreSQL Setup

## Install Dependencies

```bash
npm i drizzle-orm pg dotenv
npm i -D drizzle-kit tsx @types/pg
```

## Environment Variables

Create `.env` in project root:

```
DATABASE_URL=postgres://postgres:mypassword@localhost:5432/postgres
```

## Connection (src/db/index.ts)

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

// Simple connection string
const db = drizzle(process.env.DATABASE_URL!);

// With config options (SSL, etc.)
const db = drizzle({
  connection: {
    connectionString: process.env.DATABASE_URL!,
    ssl: true
  }
});

// With existing Pool (for connection pooling)
import { Pool } from "pg";
const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
});
const db = drizzle({ client: pool });
```

## Schema Definition (src/db/schema.ts)

```typescript
import { integer, pgTable, varchar } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  age: integer().notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
});
```

## Drizzle Config (drizzle.config.ts)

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

## Async Query Patterns (CRUD)

```typescript
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { usersTable } from './db/schema';

const db = drizzle(process.env.DATABASE_URL!);

async function main() {
  // INSERT
  const user: typeof usersTable.$inferInsert = {
    name: 'John',
    age: 30,
    email: 'john@example.com',
  };
  await db.insert(usersTable).values(user);

  // SELECT all
  const users = await db.select().from(usersTable);
  // Returns: { id: number; name: string; age: number; email: string }[]

  // UPDATE
  await db
    .update(usersTable)
    .set({ age: 31 })
    .where(eq(usersTable.email, user.email));

  // DELETE
  await db.delete(usersTable).where(eq(usersTable.email, user.email));
}
```

## File Structure

```
project-root/
├── drizzle/              # Migration files + snapshots
├── src/
│   ├── db/
│   │   ├── index.ts      # DB connection
│   │   └── schema.ts     # Table definitions
│   └── index.ts          # App entry
├── .env
├── drizzle.config.ts
└── package.json
```
