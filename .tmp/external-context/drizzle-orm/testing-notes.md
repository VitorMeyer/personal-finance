---
source: Drizzle ORM Official Docs + Community Patterns
library: drizzle-orm
package: drizzle-orm
topic: testing-considerations
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/guides
version: v1.0
---

# Drizzle ORM - Testing Considerations

## Testing Strategies

### 1. Integration Tests with Real Database (Recommended)
Test actual SQL behavior against a real PostgreSQL instance.

```typescript
// test/setup.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

let db: ReturnType<typeof drizzle>;

beforeAll(async () => {
  const pool = new Pool({
    connectionString: process.env.TEST_DATABASE_URL,
  });
  db = drizzle(pool);
  await migrate(db, { migrationsFolder: './drizzle' });
});

afterAll(async () => {
  await pool.end();
});
```

### 2. Docker-based Test Database
```bash
# docker-compose.test.yml
services:
  test-db:
    image: postgres:16
    environment:
      POSTGRES_DB: test_db
      POSTGRES_USER: test
      POSTGRES_PASSWORD: test
    ports:
      - "5433:5432"
```

```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    setupFiles: ['./test/setup.ts'],
    pool: 'forks',  // Isolate tests
  },
});
```

### 3. Transaction Rollback Pattern
Wrap each test in a transaction that rolls back:

```typescript
import { db } from './db';

beforeEach(async () => {
  await db.execute(sql`BEGIN`);
});

afterEach(async () => {
  await db.execute(sql`ROLLBACK`);
});

test('creates user', async () => {
  const result = await db.insert(users).values({ name: 'Test' }).returning();
  expect(result[0].name).toBe('Test');
});
```

### 4. Truncate Between Tests
```typescript
import { sql } from 'drizzle-orm';

async function clearTables() {
  await db.execute(sql`TRUNCATE TABLE ${users}, ${posts} CASCADE`);
}

beforeEach(clearTables);
```

---

## Mocking Drizzle (Unit Tests)

For unit tests that don't need real DB:

```typescript
// Mock the db module
vi.mock('./db', () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue([{ id: 1, name: 'Test' }]),
  },
}));
```

---

## Type Testing

Use `expectTypeOf` from Vitest:

```typescript
import { expectTypeOf } from 'vitest';

test('select returns correct types', async () => {
  const result = await db.select().from(users);
  expectTypeOf(result).toEqualTypeOf<{
    id: number;
    name: string;
    email: string;
  }[]>();
});
```

---

## Best Practices

1. **Use a separate test database** - never test against production
2. **Run migrations in test setup** - ensure schema is current
3. **Isolate tests** - use transactions or truncation
4. **Test SQL behavior** - Drizzle generates real SQL, test it
5. **Don't mock what you don't own** - prefer integration tests for DB layer
6. **Use `db.$count()` for assertions** - simpler than counting results
7. **Test error cases** - unique violations, null constraints

---

## Common Testing Gotchas

| Issue | Solution |
|-------|----------|
| Tests interfere with each other | Use transaction rollback or truncation |
| Slow tests | Use connection pooling, parallelize where possible |
| Flaky tests | Ensure proper cleanup, avoid auto-increment collisions |
| Type mismatches | Use `$inferSelect`/`$inferInsert` for type assertions |
| Migration drift | Run `drizzle-kit push` before tests in CI |

---

## CI/CD Considerations

```yaml
# GitHub Actions example
jobs:
  test:
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: test_db
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
        ports:
          - 5432:5432
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npx drizzle-kit push
      - run: npm test
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/test_db
```
