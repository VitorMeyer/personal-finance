---
source: Official Drizzle ORM Docs
library: drizzle-orm
package: drizzle-kit
topic: drizzle.config.ts for PostgreSQL
fetched: 2026-06-18T00:00:00Z
official_docs: https://orm.drizzle.team/docs/drizzle-config-file
---

# Drizzle Config File for PostgreSQL

## Basic Configuration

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

## Key Configuration Options

### `dialect` (required)

For PostgreSQL, set `dialect: "postgresql"`. Valid values:
- `postgresql` | `mysql` | `sqlite` | `turso` | `singlestore` | `mssql` | `cockroachdb`

### `schema`

Glob-based path to Drizzle schema file(s). Supports:
- Single file: `"./src/schema.ts"`
- Glob pattern: `"./src/**/schema.ts"` or `"./src/schema/*"`
- Array: `["./src/user/schema.ts", "./src/posts/schema.ts"]`

### `out`

Output folder for SQL migration files. Defaults to `"drizzle"`.

### `driver` (optional - for special cases)

Drizzle Kit auto-picks the driver based on `dialect`. Only needed for exceptions:
- `aws-data-api` - for AWS Data API
- `d1-http` - for Cloudflare D1
- `pglite` - for PGLite

**For standard PostgreSQL with node-postgres or postgres.js: do NOT set `driver`.**

### `dbCredentials` for PostgreSQL

**Option 1: URL string (recommended)**
```typescript
dbCredentials: {
  url: process.env.DATABASE_URL!,
}
```

**Option 2: Individual params**
```typescript
dbCredentials: {
  host: "host",
  port: 5432,
  user: "user",
  password: "password",
  database: "dbname",
  ssl: true, // boolean | "require" | "allow" | "prefer" | "verify-full"
}
```

## Extended Config Example

```typescript
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  dialect: 'postgresql',
  schema: './src/schema.ts',

  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },

  extensionsFilters: ['postgis'],  // ignore PostGIS tables
  schemaFilter: 'public',          // manage specific schemas
  tablesFilter: '*',               // glob filter for tables

  migrations: {
    prefix: 'timestamp',
    table: '__drizzle_migrations__',
    schema: 'public',
  },

  breakpoints: true,
  strict: true,    // prompt confirmation for push
  verbose: true,   // print SQL statements
});
```

## Multiple Config Files

For separate dev/prod configs:
```bash
npx drizzle-kit generate --config=drizzle-dev.config.ts
npx drizzle-kit generate --config=drizzle-prod.config.ts
```

## Gotchas

- **`dialect` is required** - omitting it will fail
- **Do NOT set `driver`** for standard PostgreSQL connections (node-postgres, postgres.js)
- **`driver` is ONLY for**: AWS Data API, Cloudflare D1 HTTP, PGLite
- **`schema` path** must be relative to project root, not to config file
- **`dbCredentials.url`** takes precedence over individual host/port/user/password params
- **Migrations table** defaults to `__drizzle_migrations` in `drizzle` schema; change via `migrations` option if needed
