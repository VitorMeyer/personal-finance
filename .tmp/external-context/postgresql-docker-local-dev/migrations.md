---
source: Drizzle ORM Docs
library: Drizzle ORM
package: drizzle-kit
topic: PostgreSQL migrations with drizzle-kit
fetched: 2026-06-19T00:00:00Z
official_docs: https://orm.drizzle.team/docs/migrations
---

# Drizzle Kit Migrations for PostgreSQL

## Three Strategies

| Command | Use Case | How It Works |
|---------|----------|--------------|
| `drizzle-kit generate` | Generate migration files | Creates SQL files from schema diff |
| `drizzle-kit migrate` | Apply migrations | Runs generated SQL files in order |
| `drizzle-kit push` | Direct schema sync | Pushes schema directly to DB (no files) |

## Recommended Workflow

### 1. Define Schema

```typescript
// src/db/schema.ts
import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content"),
  authorId: integer("author_id")
    .references(() => users.id)
    .notNull(),
});
```

### 2. Configure drizzle-kit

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

### 3. Generate Migration

```bash
npx drizzle-kit generate
```

Creates files like:
```
drizzle/
├── 0000_initial.sql
├── 0001_add_posts.sql
└── meta/
    └── _journal.json
```

### 4. Apply Migration

```bash
npx drizzle-kit migrate
```

## Push vs Generate+Migrate

### Use `push` for:
- Rapid prototyping
- Local development
- No need for migration history
- Quick experiments

```bash
npx drizzle-kit push
```

### Use `generate` + `migrate` for:
- Production databases
- Team collaboration
- Audit trail of changes
- Rollback capability

## Package.json Scripts

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:drop": "drizzle-kit drop",
    "db:check": "drizzle-kit check"
  }
}
```

## Programmatic Migration (Runtime)

```typescript
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "./db";

// Run migrations at application startup
await migrate(db, { migrationsFolder: "./drizzle" });
```

## Common Patterns

### Multiple Schema Files

```typescript
// drizzle.config.ts
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/**/*.ts",  // Glob pattern
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

### Custom Migration Directory

```typescript
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./migrations",  // Custom output dir
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

## Gotchas

1. **`push` overwrites schema** - Don't use in production
2. **Migration files are immutable** - Don't edit generated SQL files after applying
3. **One-way migrations** - No built-in rollback; create reverse migrations manually
4. **Schema changes only** - Data migrations need custom SQL files
5. **Naming matters** - Table/column names in schema must match SQL exactly

## Drizzle Studio (GUI)

```bash
npx drizzle-kit studio
```

Opens browser-based database explorer at `https://local.drizzle.studio`.
