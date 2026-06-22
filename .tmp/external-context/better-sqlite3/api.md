---
source: GitHub
library: better-sqlite3
package: better-sqlite3
topic: API reference - pragma, backup, loadExtension, compilation
fetched: 2026-06-18
official_docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md
---

# better-sqlite3 API Reference

## Key Methods for Encryption

### .pragma(string, [options]) -> results
Executes PRAGMA statements and returns results. Use this for setting encryption keys:
```js
db.pragma("key = 'your-passphrase'");
db.pragma('cache_size = 32000');
console.log(db.pragma('cache_size', { simple: true })); // => 32000
```

### .backup(destination, [options]) -> promise
Initiates a backup of the database. Returns a promise.
- Backup file is a regular SQLite database file
- Can continue using database normally during backup
- If same connection mutates DB during backup, mutations are reflected automatically
- If DIFFERENT connection mutates DB during backup, backup is forcefully restarted
- **Recommendation**: single connection responsible for mutations when doing online backups

### .loadExtension(path, [entryPoint]) -> this
Loads compiled SQLite extensions. Key for SQLCipher integration:
```js
db.loadExtension('./my-extensions/compress.so');
```
**Critical**: Must be compiled/linked against compatible SQLite version.

### new Database(path, [options])
- `options.nativeBinding`: provide file path of `better_sqlite3.node` if build system moves files
- Supports `:memory:` for in-memory databases

## Compilation / Custom SQLite

### Custom SQLite Amalgamation
To use customized SQLite (e.g., with encryption):
```bash
npm install better-sqlite3 --build-from-source --sqlite3=/path/to/sqlite-amalgamation
```

The amalgamation directory must contain `sqlite3.c` and `sqlite3.h`. Compile-time options defined directly in `sqlite3.c`:
```c
#define SQLITE_ENABLE_FTS5 1
#define SQLITE_DEFAULT_CACHE_SIZE 16000
```

### SQLCipher as Drop-in Replacement
If using a SQLite encryption extension that is a drop-in replacement (such as SEE or sqleet), simply replace `sqlite3.c` and `sqlite3.h` with the source files of your encryption extension.

**For SQLCipher**: Replace the amalgamation files with SQLCipher's amalgamation files to get full database encryption at rest.

### Bundled SQLite Version
Currently uses SQLite version 3.53.2 with these key compile options:
- `SQLITE_THREADSAFE=2` (serialized mode)
- `SQLITE_DEFAULT_WAL_SYNCHRONOUS=1`
- `SQLITE_DEFAULT_FOREIGN_KEYS=1`

## Statement Methods
- `.run()` - execute, returns {changes, lastInsertRowid}
- `.get()` - returns first row or undefined
- `.all()` - returns array of rows
- `.iterate()` - returns iterator for rows

## Binding Parameters
- Anonymous: `?`
- Named: `@foo`, `:foo`, `$foo`
- BLOB values stored as Node.js Buffer

## Transaction Functions
```js
const insertMany = db.transaction((cats) => {
  for (const cat of cats) insert.run(cat);
});
// Supports nested transactions (savepoints)
// Does NOT work with async functions
```
