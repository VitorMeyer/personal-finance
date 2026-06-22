---
source: Official GitHub
library: better-sqlite3
package: better-sqlite3
topic: custom-amalgamation-build
fetched: 2026-06-18T00:00:00Z
official_docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md
---

# better-sqlite3: Custom SQLite/SQLCipher Amalgamation Build

## How Custom Builds Work

better-sqlite3 supports using a customized version of SQLite by specifying a custom amalgamation directory during installation. This is the primary mechanism for integrating SQLCipher.

**Source**: [compilation.md](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/compilation.md)

## Core Command

```bash
npm install better-sqlite3 --build-from-source --sqlite3=/path/to/sqlite-amalgamation
```

**Required flags**:
- `--build-from-source` — Forces native compilation from source instead of using prebuilt binaries
- `--sqlite3=/path/to/dir` — Points to directory containing `sqlite3.c` and `sqlite3.h`

## Critical: package.json Integration

When `better-sqlite3` is listed as a dependency in `package.json`, a plain `npm install` will **NOT** apply the custom build flags. Instead, use a `preinstall` script:

```json
{
  "scripts": {
    "preinstall": "npm install better-sqlite3 --no-save --build-from-source --sqlite3=\"$(pwd)/sqlcipher-amalgamation\""
  }
}
```

**Key**: Remove `better-sqlite3` from `dependencies` and let the `preinstall` script handle installation.

## Amalgamation Directory Requirements

Your amalgamation directory **must** contain:
- `sqlite3.c` — The C amalgamation source file
- `sqlite3.h` — The C header file

## Compile-Time Options

Any desired [SQLite compile-time options](https://www.sqlite.org/compile.html) must be defined **directly within `sqlite3.c`** at the top of the file:

```c
// These go at the top of sqlite3.c
#define SQLITE_ENABLE_FTS5 1
#define SQLITE_DEFAULT_CACHE_SIZE 16000

// ... the original content of the file remains below
```

## Drop-in Encryption Extensions

From the official docs:

> If you're using a SQLite encryption extension that is a drop-in replacement for SQLite (such as [SEE](https://www.sqlite.org/see/doc/release/www/readme.wiki) or [sqleet](https://github.com/resilar/sqleet)), then simply replace `sqlite3.c` and `sqlite3.h` with the source files of your encryption extension.

**SQLCipher is such a drop-in replacement.** Use `sqlcipher.c` and `sqlcipher.h` (or the amalgamation output) as the replacements.

## Step-by-Step Example

1. Build SQLCipher from source (produces amalgamation files)
2. Move `sqlcipher.c` → `sqlite3.c` and `sqlcipher.h` → `sqlite3.h` into your amalgamation directory
3. Add compile-time options to the top of `sqlite3.c` if needed
4. Add `preinstall` script to `package.json`
5. Remove `better-sqlite3` from `dependencies`
6. Run `npm install`

## Bundled SQLite Configuration

The default bundled SQLite (v3.53.2) includes these compile options (for reference — your SQLCipher build will have different options):

```
SQLITE_DEFAULT_FOREIGN_KEYS=1
SQLITE_ENABLE_FTS5
SQLITE_ENABLE_JSON1
SQLITE_ENABLE_RTREE
SQLITE_THREADSAFE=2
... (and many more)
```

## Native Compilation Requirements

better-sqlite3 uses `node-gyp` for native compilation. Requirements:

### macOS
- Xcode Command Line Tools: `xcode-select --install`
- Python 3 (usually pre-installed)

### Linux
- `build-essential` (Debian/Ubuntu): `sudo apt-get install build-essential`
- Python 3
- `node-gyp` prerequisites

### Windows
- Visual Studio Build Tools (install via Node.js installer's "Tools for Native Modules" option)
- Or: `C:\Program Files\nodejs\install_tools.bat`

## Troubleshooting

- Delete `node_modules` and `$HOME/.node-gyp`, then reinstall
- No spaces or special characters in project path
- Use supported Node.js LTS versions
- For Electron: use `electron-rebuild`

**Source**: [troubleshooting.md](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/troubleshooting.md)
