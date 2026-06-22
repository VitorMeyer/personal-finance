---
source: Context7 API
library: drizzle-orm
package: drizzle-orm
topic: testing and database reset
fetched: 2026-06-19T12:00:00Z
official_docs: https://orm.drizzle.team/docs/seed-overview
---

## Testing Patterns with Drizzle ORM

### Database Reset with drizzle-seed

```typescript
import * as schema from './schema.ts';
import { reset } from 'drizzle-seed';
import { drizzle } from 'drizzle-orm/postgres-js';

async function main() {
  const db = drizzle(process.env.DATABASE_URL!);
  await reset(db, schema);
}
```

PostgreSQL uses `TRUNCATE tableName1, tableName2, ... CASCADE;`

### Node Test Runner Pattern

```typescript
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

let db: ReturnType<typeof drizzle>;
let client: postgres.Sql;

before(async () => {
  client = postgres(process.env.TEST_DATABASE_URL!);
  db = drizzle({ client, schema });
  await reset(db, schema); // clean state
});

after(async () => {
  await client.end(); // close connection pool
});

describe('users', () => {
  it('should insert and retrieve user', async () => {
    await db.insert(schema.users).values({ name: 'Test', email: 'test@example.com' });
    const users = await db.select().from(schema.users);
    assert.equal(users.length, 1);
  });
});
```

### Test Database Setup Strategy

1. Create dedicated test database (separate from dev/prod)
2. Run migrations before tests: `npx drizzle-kit migrate`
3. Reset data between tests using `reset(db, schema)` or manual TRUNCATE
4. Close connections in teardown to prevent hanging

### Manual TRUNCATE (alternative to drizzle-seed)

```typescript
import { sql } from 'drizzle-orm';

await db.execute(sql`TRUNCATE TABLE ${schema.users}, ${schema.posts} CASCADE`);
```
