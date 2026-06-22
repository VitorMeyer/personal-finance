---
source: GitHub
library: better-sqlite3
package: better-sqlite3
topic: Compilation and custom SQLite amalgamation
fetched: 2026-06-18
official_docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md
---

# better-sqlite3 - Custom Configuration

## Custom SQLite Amalgamation
To use a customized version of SQLite with better-sqlite3:
```bash
npm install better-sqlite3 --build-from-source --sqlite3=/path/to/sqlite-amalgamation
```

### Step-by-Step Example
1. Download SQLite source code from sqlite.com/download.html
2. Unzip and move `sqlite3.c` and `sqlite3.h` to project folder
3. Add preinstall script to package.json
4. Define compile-time options at top of `sqlite3.c`
5. Remove `better-sqlite3` from dependencies
6. Run `npm install`

### SQLCipher Integration
If using a SQLite encryption extension that is a drop-in replacement for SQLite (such as SEE or sqleet), simply replace `sqlite3.c` and `sqlite3.h` with the source files of your encryption extension.

**For SQLCipher**: Replace the amalgamation files with SQLCipher's amalgamation to get full database encryption.

### Bundled Configuration
Default: SQLite version 3.53.2 with these compile options:
- `SQLITE_THREADSAFE=2` (serialized mode)
- `SQLITE_DEFAULT_WAL_SYNCHRONOUS=1`
- `SQLITE_DEFAULT_FOREIGN_KEYS=1`
- `SQLITE_ENABLE_FTS5`
- `SQLITE_ENABLE_JSON1`
- `SQLITE_ENABLE_RTREE`

## Package.json Preinstall Script
```json
{
  "scripts": {
    "preinstall": "npm install better-sqlite3@'^7.0.0' --no-save --build-from-source --sqlite3=\"$(pwd)/sqlite-amalgamation\""
  }
}
```
