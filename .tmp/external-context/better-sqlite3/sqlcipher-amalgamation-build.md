---
source: Context7 API + GitHub official docs
library: better-sqlite3 / better-sqlite3-multiple-ciphers
package: better-sqlite3
topic: SQLCipher amalgamation build with SQLITE_TEMP_STORE
fetched: 2026-06-18
official_docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md
---

# SQLCipher + better-sqlite3: SQLITE_TEMP_STORE Build Issue

## Root Cause Analysis

### The `#error` guard in SQLCipher

SQLCipher's `crypto.c` (which is amalgamated into `sqlite3.c`) contains a preprocessor guard:

```c
#if !defined(SQLITE_TEMP_STORE) || (SQLITE_TEMP_STORE < 2 || SQLITE_TEMP_STORE > 3)
#error "SQLCipher must be compiled with -DSQLITE_TEMP_STORE=<2 or 3>"
#endif
```

This fires when `SQLITE_TEMP_STORE` is undefined OR not 2 or 3.

### Why the amalgamation doesn't propagate the define

When you run SQLCipher's configure:
```
./configure --enable-tempstore=yes CFLAGS="-DSQLITE_HAS_CODEC"
```

The output includes: `Library feature flags: ... -DSQLITE_TEMP_STORE=2 -DSQLITE_THREADSAFE=0`

**However**, `SQLITE_TEMP_STORE=2` is a **compiler flag** (passed via CFLAGS during `make`), NOT a `#define` embedded in the generated `sqlite3.c` source. The `make sqlite3.c` amalgamation target generates a self-contained `.c` file, but does NOT bake configure-time CFLAGS into it as `#define` directives.

### Why better-sqlite3 doesn't pass the define

From `deps/sqlite3.gyp` (line-for-line):

```python
'conditions': [
  ['sqlite3 == ""', {
    'includes': ['defines.gypi'],   # <-- When using BUNDLED sqlite: ALL defines from defines.gypi
  }, {
    'defines': [
      # This is currently required by better-sqlite3.
      'SQLITE_ENABLE_COLUMN_METADATA',
    ],                              # <-- When using CUSTOM amalgamation: ONLY this one define!
  }]
],
```

**This is the critical issue.** When you use `--sqlite3=/path/to/custom`, better-sqlite3 only passes `-DSQLITE_ENABLE_COLUMN_METADATA` as a compiler flag. It does NOT pass `SQLITE_TEMP_STORE`, `SQLITE_THREADSAFE`, or any other defines. The `defines.gypi` (which contains all ~30 defines including `SQLITE_THREADSAFE=2`) is only included for the bundled build.

### Why CFLAGS/CXXFLAGS env vars won't work reliably

better-sqlite3's `sqlite3.gyp` defines compilation for the sqlite3 static library target with hardcoded flags:
```python
'cflags': ['-std=c99', '-w'],
'xcode_settings': {
  'OTHER_CFLAGS': ['-std=c99'],
  'WARNING_CFLAGS': ['-w'],
},
```

node-gyp does NOT automatically inherit environment `CFLAGS`/`CXXFLAGS` into the build. The `defines` array in `.gyp` files is what controls `-D` flags.

### The npm `--build-from-source` and `--sqlite3` warnings

npm 11 warns about `--build-from-source` and `--sqlite3` as "unknown configs" because:
- `--build-from-source` IS a recognized npm config for native modules (maps to `npm_config_build_from_source`), but npm may still warn
- `--sqlite3=/path` is a custom config key that npm doesn't natively know about (it gets passed to node-gyp as `npm_config_sqlite3`)

These are **cosmetic warnings** — the flags still work. To suppress them, use env vars or `.npmrc`.

## Recommended Solution

**Inject `#define SQLITE_TEMP_STORE 2` at the top of the copied `sqlite3.c` amalgamation, unconditionally.**

This is the **officially documented** approach from better-sqlite3's compilation docs:

> "Any desired compile time options must be defined directly within `sqlite3.c`"

From `docs/compilation.md`:
```c
// These go at the top of the file
#define SQLITE_ENABLE_FTS5 1
#define SQLITE_DEFAULT_CACHE_SIZE 16000

// ... the original content of the file remains below
```

### Exact Script Change

In `scripts/setup-sqlcipher.sh`, after the amalgamation is generated and `sqlite3.c`/`sqlite3.h` are copied to the target directory, inject the define at the top of the copied `sqlite3.c`:

```bash
# After copying sqlite3.c and sqlite3.h to the amalgamation directory:
# Inject SQLITE_TEMP_STORE=2 at the top of sqlite3.c
# This is required because:
#   1. SQLCipher configure generates -DSQLITE_TEMP_STORE=2 as a CFLAG, not a #define in source
#   2. better-sqlite3 only passes SQLITE_ENABLE_COLUMN_METADATA for custom amalgamations
#   3. SQLCipher's crypto.c has an #error guard that requires SQLITE_TEMP_STORE=2 or 3
SQLITE_AMALGAMATION_DIR="..." # your target directory

# Prepend the define before the first line of sqlite3.c
sed -i '' '1i\
#define SQLITE_TEMP_STORE 2
' "${SQLITE_AMALGAMATION_DIR}/sqlite3.c"
```

Or using a temp file approach (more portable):
```bash
{
  echo '#define SQLITE_TEMP_STORE 2'
  cat "${SQLITE_AMALGAMATION_DIR}/sqlite3.c"
} > "${SQLITE_AMALGAMATION_DIR}/sqlite3.c.tmp" && mv "${SQLITE_AMALGAMATION_DIR}/sqlite3.c.tmp" "${SQLITE_AMALGAMATION_DIR}/sqlite3.c"
```

### Why this works

1. The `#define SQLITE_TEMP_STORE 2` is processed by the C preprocessor BEFORE any `#include` or code
2. When SQLCipher's amalgamated crypto code encounters the `#error` guard, `SQLITE_TEMP_STORE` IS defined as 2, so the check passes
3. This is exactly how better-sqlite3 intends custom compile options to work (per their docs)

### Alternative approaches (NOT recommended)

| Approach | Why NOT |
|----------|---------|
| Pass `CFLAGS="-DSQLITE_TEMP_STORE=2"` to npm | node-gyp doesn't inherit env CFLAGS; `defines` in .gyp are the mechanism |
| Modify `binding.gyp` / `sqlite3.gyp` | Fragile, breaks on npm reinstall, not portable |
| Use `better-sqlite3-multiple-ciphers` instead | Works but changes the entire library; unnecessary if you just need the define fix |
| Pass `npm_config_cflags` | Not a standard node-gyp mechanism |

### About the npm warnings

To suppress npm 11 warnings about unknown configs, use environment variables instead of CLI flags:

```bash
npm_config_build_from_source=true \
npm_config_sqlite3="$(pwd)/sqlcipher-amalgamation" \
npm install better-sqlite3 --no-save
```

Or add to `.npmrc`:
```
build-from-source=true
sqlite3=./sqlcipher-amalgamation
```

## References

- better-sqlite3 compilation docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md
- better-sqlite3 binding.gyp: https://github.com/WiseLibs/better-sqlite3/blob/master/binding.gyp
- better-sqlite3 sqlite3.gyp: https://github.com/WiseLibs/better-sqlite3/blob/master/deps/sqlite3.gyp
- better-sqlite3 defines.gypi: https://github.com/WiseLibs/better-sqlite3/blob/master/deps/defines.gypi
- better-sqlite3 copy.js: https://github.com/WiseLibs/better-sqlite3/blob/master/deps/copy.js
- better-sqlite3-multiple-ciphers: https://github.com/m4heshd/better-sqlite3-multiple-ciphers
