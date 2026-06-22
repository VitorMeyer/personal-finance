---
source: Context7 API
library: postgres.js
package: postgres
topic: connection lifecycle and cleanup
fetched: 2026-06-19T12:00:00Z
official_docs: https://github.com/porsager/postgres
---

## postgres-js Connection Lifecycle

### Graceful Shutdown with `sql.end()`

```javascript
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL);

// Graceful shutdown - wait for queries to complete
process.on('SIGTERM', async () => {
  console.log('Shutting down...');
  await sql.end();  // Waits for all queries to finish
  process.exit(0);
});

// Shutdown with timeout
process.on('SIGINT', async () => {
  console.log('Forcing shutdown in 5 seconds...');
  await sql.end({ timeout: 5 });  // Force close after 5 seconds
  process.exit(0);
});
```

### Connection Pool Configuration

```javascript
const sql = postgres({
  max: 10,              // max connections in pool
  idle_timeout: 20,     // close idle connections after 20s
  max_lifetime: 60 * 30, // max connection age: 30 min
  connect_timeout: 10,  // connection timeout: 10s
  onclose: connId => console.log(`Connection ${connId} closed`),
  onnotice: notice => console.log('Notice:', notice.message),
});
```

### Drizzle + postgres-js Cleanup Pattern

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL);
const db = drizzle({ client });

// When done (tests, shutdown, script end):
await client.end();
```

### Key Points

- `sql.end()` rejects new queries and closes all underlying connections
- Always call `await client.end()` before process exit to prevent hanging
- For test suites: close in `after()` / `afterAll()` hooks
- For scripts: close at end of `main()` function
- Connections are managed automatically for queries; `end()` is for explicit cleanup
