---
source: Drizzle ORM Docs + Best Practices
library: Drizzle ORM + Vitest
package: drizzle-orm + vitest
topic: Test database setup for Node.js/TypeScript
fetched: 2026-06-19T00:00:00Z
official_docs: https://orm.drizzle.team/docs/goodies
---

# Test Database Setup for Node.js/TypeScript

## Strategy Overview

| Approach | Pros | Cons |
|----------|------|------|
| Separate test DB | Simple, isolated | Requires setup script |
| Transaction rollback | Fast, no cleanup | Complex, can hide bugs |
| Docker per test | Full isolation | Slow, resource heavy |
| Mock database | Fastest unit tests | No real SQL testing |

## Approach 1: Separate Test Database (Recommended)

### Docker Compose with Test DB

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:17-alpine
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app_dev
    volumes:
      - ./scripts/create-test-db.sh:/docker-entrypoint-initdb.d/01-create-test-db.sh
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

**`scripts/create-test-db.sh`:**
```bash
#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
    CREATE DATABASE app_test;
    GRANT ALL PRIVILEGES ON DATABASE app_test TO $POSTGRES_USER;
EOSQL
```

### Environment Variables

```env
# .env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app_dev
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app_test
```

### Test Utilities

```typescript
// src/db/test-utils.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import * as schema from "./schema";

let testPool: Pool;
let testDb: ReturnType<typeof drizzle>;

export async function setupTestDb() {
  testPool = new Pool({
    connectionString: process.env.TEST_DATABASE_URL,
  });
  testDb = drizzle({ client: testPool, schema });
  
  // Run migrations before tests
  await migrate(testDb, { migrationsFolder: "./drizzle" });
  
  return testDb;
}

export async function teardownTestDb() {
  await testPool?.end();
}

export async function clearTables() {
  // Truncate all tables (order matters for FK constraints)
  await testDb.execute(`TRUNCATE TABLE posts, users RESTART IDENTITY CASCADE`);
}
```

### Vitest Setup

```typescript
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./src/db/test-setup.ts"],
    pool: "forks",  // Isolate test processes
  },
});
```

```typescript
// src/db/test-setup.ts
import { setupTestDb, teardownTestDb } from "./test-utils";
import { beforeAll, afterAll } from "vitest";

beforeAll(async () => {
  await setupTestDb();
});

afterAll(async () => {
  await teardownTestDb();
});
```

### Test Example

```typescript
// src/__tests__/users.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { db } from "../db/test-utils";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";

describe("Users", () => {
  beforeEach(async () => {
    await clearTables();
  });

  it("should create a user", async () => {
    const [user] = await db
      .insert(users)
      .values({ name: "Test", email: "test@example.com" })
      .returning();

    expect(user.name).toBe("Test");
    expect(user.email).toBe("test@example.com");
  });

  it("should find user by id", async () => {
    const [created] = await db
      .insert(users)
      .values({ name: "Test", email: "test@example.com" })
      .returning();

    const [found] = await db
      .select()
      .from(users)
      .where(eq(users.id, created.id));

    expect(found).toBeDefined();
    expect(found.name).toBe("Test");
  });
});
```

## Approach 2: Transaction Rollback

```typescript
// src/db/test-utils.ts
import { db } from "./index";
import { beforeEach, afterEach } from "vitest";

let tx: any;

beforeEach(async () => {
  // Start transaction
  tx = await db.transaction();
});

afterEach(async () => {
  // Rollback all changes
  await tx.rollback();
});

export function getTestDb() {
  return tx;
}
```

⚠️ **Caveat:** This doesn't test transaction boundaries in your actual code.

## Approach 3: Mock Database (Unit Tests)

```typescript
import { describe, it, expect, vi } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../db/schema";

// No real database connection
const mockDb = drizzle.mock({ schema });

// Mock specific queries
vi.mock("../db", () => ({
  db: {
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([{ id: 1, name: "Test" }]),
      }),
    }),
  },
}));
```

## NPM Scripts

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:db:setup": "docker compose up -d db && sleep 3 && npm run db:push",
    "test:db:teardown": "docker compose down -v",
    "db:push": "drizzle-kit push",
    "db:push:test": "DATABASE_URL=$TEST_DATABASE_URL drizzle-kit push"
  }
}
```

## CI Pipeline Pattern

```yaml
# .github/workflows/test.yml
jobs:
  test:
    services:
      postgres:
        image: postgres:17-alpine
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run db:push:test
      - run: npm test
```

## Gotchas

1. **Always run migrations in test setup** - Don't assume schema exists
2. **Truncate, don't drop** - Faster, preserves schema
3. **Use `RESTART IDENTITY`** - Resets serial sequences
4. **Order matters** - Truncate child tables first (or use CASCADE)
5. **Pool cleanup** - Always close pools in teardown to prevent hanging tests
6. **Parallel tests** - Use `pool: "forks"` in Vitest for DB test isolation
