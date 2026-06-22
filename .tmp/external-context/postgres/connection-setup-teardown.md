---
source: Official GitHub README
library: postgres (postgres.js)
package: postgres
topic: connection setup, prepare: false, raw SQL, teardown
fetched: 2026-06-19
official_docs: https://github.com/porsager/postgres
---

# postgres.js - Connection, Raw SQL, and Teardown

## Installation

```bash
npm install postgres
```

## Connection Setup

```typescript
import postgres from 'postgres'

// Basic connection with DATABASE_URL
const sql = postgres('postgres://username:password@host:port/database')

// Connection with prepare: false (DISABLES prepared statements)
// Required for PgBouncer, AWS RDS Data API, some connection poolers
const sql = postgres(process.env.DATABASE_URL!, {
  prepare: false
})
```

### Key Connection Options

```typescript
const sql = postgres(url, {
  host: '',                // Postgres ip address or domain
  port: 5432,             // Postgres server port
  database: '',           // Name of database
  username: '',           // Username
  password: '',           // Password
  max: 10,                // Max number of connections in pool
  idle_timeout: 0,        // Idle connection timeout in seconds
  connect_timeout: 30,    // Connect timeout in seconds
  prepare: true,          // Auto create prepared statements (default: true)
  // Set prepare: false for environments that don't support prepared statements
})
```

## Raw SQL Execution

### Tagged Template Literals (recommended - safe, parameterized)

```typescript
const users = await sql`
  select name, age from users where age > ${60}
`
// Parameters are automatically escaped, prevents SQL injection
```

### `sql.unsafe()` - Raw String Queries

```typescript
// For raw SQL strings - no parameterization by default
await sql.unsafe('select * from users where id = ' + id)

// With prepare: true option override (not recommended for user input)
await sql.unsafe('select 1', [], { prepare: true })
```

### `sql``.simple()` - Multiple Statements

```typescript
// Simple queries support multiple statements (no parameters)
await sql`select 1; select 2;`.simple()
```

### TRUNCATE CASCADE Example

```typescript
// Using tagged template (safe, parameterized)
await sql`TRUNCATE TABLE users CASCADE`

// Using unsafe for dynamic table names
await sql`TRUNCATE TABLE ${sql('users')} CASCADE`

// Multiple tables
await sql`TRUNCATE TABLE users, accounts, sessions CASCADE`

// Using unsafe for completely dynamic SQL
await sql.unsafe('TRUNCATE TABLE users, accounts, sessions CASCADE')
```

## Connection Teardown / Cleanup

### `sql.end()` - Close All Connections

```typescript
// Gracefully close all connections in the pool
await sql.end()
```

### `sql.end({ timeout: 0 })` - Immediate Close

```typescript
// Close immediately without waiting for queries
await sql.end({ timeout: 0 })
```

### Full Test Setup/Teardown Pattern

```typescript
import postgres from 'postgres'

let sql: ReturnType<typeof postgres>

beforeAll(() => {
  sql = postgres(process.env.DATABASE_URL!, { prepare: false })
})

afterAll(async () => {
  await sql.end()
})

beforeEach(async () => {
  // Reset database state
  await sql`TRUNCATE TABLE users, accounts CASCADE`
})
```

## TypeScript Support

postgres.js has built-in TypeScript support. The `sql` tagged template returns `Result<T>[]` where T is inferred from the query.

```typescript
interface User {
  id: number
  name: string
  age: number
}

const users = await sql<User[]>`select * from users`
// users is typed as User[]
```

## Important Notes

- `prepare: false` disables prepared statements - needed for PgBouncer and some managed PostgreSQL services
- `sql.end()` returns a Promise - must be awaited
- Connections are lazy - no connection made until first query
- Default pool size is 10 connections
- `max_lifetime` defaults to 30-60 minutes randomly
