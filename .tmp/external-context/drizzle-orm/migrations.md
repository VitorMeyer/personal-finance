---
source: Official Drizzle Docs
library: drizzle-orm
package: drizzle-kit
topic: Migrations
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/migrations
---

# Drizzle Migrations

## Migration Strategies

### Option 1: `push` (Dev/Prototyping)
Directly apply schema changes to DB. No migration files. Best for rapid iteration.

```bash
npx drizzle-kit push
```

### Option 2: `generate` + `migrate` (Production Recommended)
Generate SQL migration files, then apply them.

```bash
# Generate migration SQL files
npx drizzle-kit generate

# Apply migrations to database
npx drizzle-kit migrate
```

### Option 3: `pull` (Database-First / Existing DB)
Introspect existing database and generate TypeScript schema.

```bash
npx drizzle-kit pull --init
```

Generates:
- `drizzle/schema.ts` - TypeScript table definitions
- `drizzle/relations.ts` - Relational query definitions
- `drizzle/meta/` - Snapshots
- `drizzle/*/migration.sql` - SQL migration files

Transfer generated code to your actual schema file (e.g., `src/db/schema.ts`).

### Option 4: Runtime Migrations (Zero-Downtime Deploys)
Apply migrations at application startup:

```typescript
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const db = drizzle(process.env.DATABASE_URL);
await migrate(db, { migrationsFolder: './drizzle' });
```

### Option 5: `export` (External Tools)
Output SQL to console for use with Atlas, Liquibase, etc.

```bash
npx drizzle-kit export
```

## CLI Commands Reference

| Command | Purpose |
|---------|---------|
| `drizzle-kit generate` | Generate SQL migration files from schema diff |
| `drizzle-kit migrate` | Apply pending migrations to database |
| `drizzle-kit push` | Push schema directly to database (no files) |
| `drizzle-kit pull` | Introspect database → generate TypeScript schema |
| `drizzle-kit export` | Output SQL migration to console |
| `drizzle-kit check` | Check for migration conflicts |
| `drizzle-kit up` | Apply specific migration |
| `drizzle-kit studio` | Open Drizzle Studio UI |

## Migration File Structure

```
drizzle/
├── 20242409125510_premium_mister_fear/
│   ├── snapshot.json
│   └── migration.sql
├── meta/
│   └── _journal.json
├── schema.ts          # Generated (move to src/db/)
└── relations.ts       # Generated (move to src/db/)
```
