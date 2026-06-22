---
source: SQLCipher GitHub README + Zetetic Official Docs
library: sqlcipher
package: sqlcipher
topic: build-configure-flags
fetched: 2026-06-18T00:00:00Z
official_docs: https://github.com/sqlcipher/sqlcipher
---

# SQLCipher Build Configuration (Current)

## Key Finding: `--enable-tempstore` is OBSOLETE

**`--enable-tempstore=yes` has been replaced with `--with-tempstore=yes`** in current SQLCipher versions.

## Required Configure Flags

```bash
./configure --with-tempstore=yes \
  CFLAGS="-DSQLITE_HAS_CODEC -DSQLITE_EXTRA_INIT=sqlcipher_extra_init -DSQLITE_EXTRA_SHUTDOWN=sqlcipher_extra_shutdown" \
  LDFLAGS="-lcrypto"
```

## Required Definitions

1. `SQLITE_HAS_CODEC` - Enables encryption codec
2. `SQLITE_TEMP_STORE=2` or `SQLITE_TEMP_STORE=3` - Use `--with-tempstore=yes` to set this
3. `SQLITE_EXTRA_INIT=sqlcipher_extra_init` - SQLCipher initialization
4. `SQLITE_EXTRA_SHUTDOWN=sqlcipher_extra_shutdown` - SQLCipher shutdown
5. `SQLITE_THREADSAFE=1` or `=2` - Enabled automatically by configure

## What `--with-tempstore=yes` Does

Sets `SQLITE_TEMP_STORE=2` which stores temp tables in memory by default but allows them to be stored on disk if needed.

## For better-sqlite3 with SQLCipher

When building amalgamation for better-sqlite3, use:

```bash
./configure --with-tempstore=yes \
  CFLAGS="-DSQLITE_HAS_CODEC -DSQLITE_EXTRA_INIT=sqlcipher_extra_init -DSQLITE_EXTRA_SHUTDOWN=sqlcipher_extra_shutdown" \
  LDFLAGS="-lcrypto"
make sqlite3.c
```

## References

- GitHub: https://github.com/sqlcipher/sqlcipher
- Linux Community Docs: https://www.zetetic.net/sqlcipher/sqlcipher-linux-community/
- Official Docs: https://www.zetetic.net/sqlcipher/documentation/
