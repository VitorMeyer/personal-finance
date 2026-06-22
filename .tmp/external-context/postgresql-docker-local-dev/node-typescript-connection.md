---
source: node-postgres docs + Drizzle ORM docs
library: node-postgres + Drizzle ORM
package: pg + drizzle-orm
topic: Node.js TypeScript PostgreSQL connection setup
fetched: 2026-06-19T00:00:00Z
official_docs: https://node-postgres.com/features/connecting
---

# Node.js/TypeScript PostgreSQL Connection Setup

## Environment Variables (Standard libpq)

node-postgres uses the same environment variables as `psql`:

| Variable | Default | Description |
|----------|---------|-------------|
| `PGUSER` | `process.env.USER` | Database user |
| `PGPASSWORD` | `null` | Password |
| `PGHOST` | `localhost` | Host |
| `PGPORT` | `5432` | Port |
| `PGDATABASE` | `process.env.USER` | Database name |

## `.env` File Pattern

```env
# .env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app_db
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app_test
```

## Option A: Drizzle ORM + node-postgres (Recommended)

```typescript
// src/db/index.ts
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

config({ path: ".env" });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle({ client: pool, schema });
```

**Simplest form (connection string only):**
```typescript
import { drizzle } from "drizzle-orm/node-postgres";

const db = drizzle(process.env.DATABASE_URL!);
```

**With SSL (for production/cloud):**
```typescript
import { drizzle } from "drizzle-orm/node-postgres";

const db = drizzle({
  connection: {
    connectionString: process.env.DATABASE_URL,
    ssl: true
  }
});
```

## Option B: Raw node-postgres

```typescript
import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const res = await pool.query("SELECT NOW()");
await pool.end();
```

**Using env vars directly (no connection string):**
```typescript
const pool = new Pool({
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  host: process.env.PGHOST,
  port: parseInt(process.env.PGPORT || "5432"),
  database: process.env.PGDATABASE,
});
```

## Connection URL Format Reference

```
postgresql://user:password@host:port/database
```

**Examples:**
```
# Local Docker
postgresql://postgres:postgres@localhost:5432/app_db

# With SSL params
postgresql://user:pass@host:5432/db?sslmode=require

# Unix socket
postgresql://user:pass@/var/run/postgresql/db
```

## Drizzle Config for Migrations

```typescript
// drizzle.config.ts
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

## Test Database Connection

```typescript
// src/db/test-utils.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export function createTestDb() {
  const pool = new Pool({
    connectionString: process.env.TEST_DATABASE_URL,
  });
  return drizzle({ client: pool });
}
```

## Connection Pool Sizing

Default pool size is 10. For local dev:
```typescript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,  // Reduce for local dev
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

## Mock for Unit Testing (No Database)

```typescript
import { drizzle } from "drizzle-orm/node-postgres";

// Mock database instance - no real connection
const db = drizzle.mock();

// With schema for proper typing
import * as schema from "./schema";
const db = drizzle.mock({ schema });
```
