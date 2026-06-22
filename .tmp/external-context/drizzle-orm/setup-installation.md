---
source: Drizzle ORM Official Docs
library: drizzle-orm
package: drizzle-orm
topic: setup-installation-postgresql-nextjs
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/get-started-postgresql
version: v1.0 (98% complete, beta.2 alternation-engine merged)
---

# Drizzle ORM - Setup & Installation (PostgreSQL + Next.js/TypeScript)

## Driver Options

Drizzle supports two PostgreSQL drivers:
- **node-postgres** (`pg`) - traditional, battle-tested
- **postgres.js** (`postgres`) - modern, uses prepared statements by default

### Key Differences
- `node-postgres`: Can install `pg-native` for ~10% speed boost; supports per-query type parsers
- `postgres.js`: Uses prepared statements by default (may need to opt out in AWS/serverless)

---

## Option A: node-postgres (Recommended for Next.js)

### Install
```bash
npm i drizzle-orm pg dotenv
npm i -D drizzle-kit tsx @types/pg
```

### Connect
```typescript
// src/db/index.ts
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

// Simple connection string
const db = drizzle(process.env.DATABASE_URL!);

// With config options
const db = drizzle({
  connection: {
    connectionString: process.env.DATABASE_URL!,
    ssl: true
  }
});

// With existing Pool
import { Pool } from "pg";
const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle({ client: pool });
```

---

## Option B: postgres.js

### Install
```bash
npm i drizzle-orm postgres dotenv
npm i -D drizzle-kit tsx
```

### Connect
```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

const db = drizzle(process.env.DATABASE_URL!);

// With config
const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL!,
    ssl: true
  }
});
```

---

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

---

## Environment (.env)
```
DATABASE_URL=postgresql://user:password@host:5432/dbname
```

---

## Next.js Considerations
- Use `server-only` import in db module to prevent client-side usage
- For serverless: consider connection pooling (e.g., PgBouncer, Neon, Supabase)
- `postgres.js` prepared statements may need `prepare: false` in some serverless environments

## Project Structure
```
project/
  drizzle/           # Migration files
  src/
    db/
      schema.ts      # Table definitions
      index.ts       # DB connection
  .env
  drizzle.config.ts
  package.json
  tsconfig.json
```
