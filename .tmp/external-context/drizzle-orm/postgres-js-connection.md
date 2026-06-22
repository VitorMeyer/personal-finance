---
source: Context7 API
library: drizzle-orm
package: drizzle-orm/postgres-js
topic: postgres-js connection setup
fetched: 2026-06-19T12:00:00Z
official_docs: https://orm.drizzle.team/docs/get-started/postgresql
---

## Drizzle ORM + postgres-js Connection Setup

### Basic Connection

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';

const db = drizzle(process.env.DATABASE_URL);
const result = await db.execute('select 1');
```

### With postgres Client Instance (Recommended for Connection Control)

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL);
const db = drizzle({ client });
```

### With Configuration Options

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL, {
  max: 10,              // max connections in pool
  idle_timeout: 20,     // close idle connections after 20s
  max_lifetime: 60 * 30, // max connection age: 30 min
  connect_timeout: 10,  // connection timeout: 10s
});
const db = drizzle({ client });
```

### Disable Prepared Statements (for PgBouncer/Supabase Transaction mode)

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL, { prepare: false });
const db = drizzle({ client });
```
