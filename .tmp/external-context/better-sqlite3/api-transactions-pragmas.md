---
source: Context7 API
library: better-sqlite3
package: better-sqlite3
topic: transactions, pragmas, prepared statements, WAL mode, migrations
fetched: 2026-06-16T00:00:00Z
official_docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md
context7_id: /wiselibs/better-sqlite3
---

# better-sqlite3 12.x — API, Transactions, Pragmas

## 1. Pragmas

### Enable WAL Mode (Essential for Web Apps)

```javascript
const Database = require('better-sqlite3');
const db = new Database('./data/app.db');

// WAL mode — dramatically improves concurrent read/write performance
db.pragma('journal_mode = WAL');

// Higher durability (optional, slight perf cost)
db.pragma('synchronous = FULL');

// Enable foreign key constraints (REQUIRED for Drizzle references)
db.pragma('foreign_keys = ON');
```

### Read Pragma Values

```javascript
// Simple return (single value)
const cacheSize = db.pragma('cache_size', { simple: true });

// Full result (array of objects)
const journalMode = db.pragma('journal_mode');
```

## 2. Prepared Statements

### Create and Execute

```javascript
// INSERT — returns { changes, lastInsertRowid }
const insert = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
const info = insert.run('user@example.com', '$argon2id$...');
console.log(info.changes);        // 1
console.log(info.lastInsertRowid); // 1
```

### SELECT — Get Single Row

```javascript
const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
const user = stmt.get('user@example.com');
// Returns row object or undefined
```

### SELECT — Get All Rows

```javascript
const stmt = db.prepare('SELECT * FROM sessions WHERE user_id = ?');
const sessions = stmt.all(userId);
// Returns array of row objects
```

### SELECT — Iterate (Memory Efficient)

```javascript
const stmt = db.prepare('SELECT * FROM users');
for (const user of stmt.iterate()) {
  console.log(user.name);
}
```

### Named Parameters

```javascript
const stmt = db.prepare('INSERT INTO cats (name, age) VALUES (@name, @age)');
stmt.run({ name: 'Joey', age: 2 });
```

## 3. Transactions

### Wrap Multiple Statements

```javascript
const insert = db.prepare('INSERT INTO cats (name, age) VALUES (@name, @age)');

const insertMany = db.transaction((cats) => {
  for (const cat of cats) insert.run(cat);
});

insertMany([
  { name: 'Joey', age: 2 },
  { name: 'Sally', age: 4 },
  { name: 'Junior', age: 1 },
]);
// All-or-nothing: either all insert or none
```

### Transaction Variants

```javascript
const insertMany = db.transaction((cats) => { /* ... */ });
const insertManyDeferred = db.transaction.deferred((cats) => { /* ... */ });
const insertManyImmediate = db.transaction.immediate((cats) => { /* ... */ });
const insertManyExclusive = db.transaction.exclusive((cats) => { /* ... */ });
```

### Nested Transactions (Savepoints)

```javascript
const outer = db.transaction(() => {
  // ... some operations
  const inner = db.transaction(() => {
    // This becomes a savepoint
  });
  inner();
});
```

### Critical Caveats

```javascript
// ❌ DO NOT mix manual and .transaction() management
// BAD: db.exec('BEGIN') inside .transaction()

// ❌ DO NOT use async functions — transaction commits before await resolves
// BAD: db.transaction(async () => { await something(); })

// ⚠️ Check transaction state on error
try {
  // ... operations
} catch (err) {
  if (!db.inTransaction) throw err; // Transaction was force-rolled back
  // Handle error while transaction is active
}
```

## 4. Database Instance

```javascript
const Database = require('better-sqlite3');

// Open/create database
const db = new Database('./data/app.db');

// With options
const db = new Database('./data/app.db', {
  readonly: false,
  fileMustExist: false,
  timeout: 5000,
  verbose: console.log, // Log all SQL
});

// Execute raw SQL
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  )
`);

// Close database
db.close();
```

## 5. Drizzle + better-sqlite3 Integration

```typescript
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

const sqlite = new Database('./data/app.db');

// Essential pragmas
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

const db = drizzle(sqlite);
```

## 6. Migration Pattern (Manual)

```javascript
const Database = require('better-sqlite3');
const db = new Database('./data/app.db');

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Run migrations in a transaction
const migrate = db.transaction(() => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)`);
});

migrate(); // Atomic — all or nothing
```

## Key Notes

- **Synchronous API** — all operations are blocking (no async). This is by design for SQLite.
- **WAL mode is critical** — enables concurrent readers with a single writer
- **`foreign_keys = ON`** must be set per-connection (not persisted in DB) — set it every time you open the DB
- **Transactions are synchronous** — wrap in `db.transaction()` for atomicity
- **`PRAGMA` should use `db.pragma()` method**, not `db.exec('PRAGMA ...')` — normalizes behavior
- **Named parameters** use `@name`, `:name`, or `$name` syntax
