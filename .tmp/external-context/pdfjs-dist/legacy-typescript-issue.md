---
source: npm registry, unpkg, Context7 research
library: pdfjs-dist
package: pdfjs-dist
topic: legacy/build/pdf.mjs TypeScript type declarations issue in Next.js
fetched: 2026-06-27T00:00:00Z
official_docs: https://mozilla.github.io/pdf.js/
github_repo: https://github.com/mozilla/pdf.js
---

# pdfjs-dist v6 TypeScript Import Issue: `pdfjs-dist/legacy/build/pdf.mjs`

## Root Cause Analysis

### Package Structure (v6.0.227)

**package.json fields:**
```json
{
  "name": "pdfjs-dist",
  "version": "6.0.227",
  "main": "build/pdf.mjs",
  "types": "types/src/pdf.d.ts",
  "engines": { "node": ">=22.13.0 || >=24" }
}
```

**Critical missing fields:**
- **No `exports` field** — Modern Node.js/TypeScript uses `exports` for subpath resolution
- **No `typesVersions` field** — Would map subpath type declarations

### Why the Error Occurs

1. **`types/src/pdf.d.ts`** exists — provides types for the main entry (`import ... from 'pdfjs-dist'`)
2. **`legacy/build/pdf.mjs`** exists — webpack-bundled version transpiled for older browsers
3. **`legacy/` directory has NO type declarations** — only `build/`, `image_decoders/`, `web/`, and `webpack.mjs`
4. **No `exports` or `typesVersions`** in package.json — TypeScript can't resolve `pdfjs-dist/legacy/build/pdf.mjs` as a subpath with types

### Directory Structure
```
pdfjs-dist/
├── build/
│   └── pdf.mjs                    # Main entry (types: types/src/pdf.d.ts)
├── types/
│   ├── src/
│   │   ├── pdf.d.ts               # Main type declarations
│   │   ├── display/
│   │   │   ├── api.d.ts
│   │   │   ├── display_utils.d.ts
│   │   │   └── ...
│   │   └── shared/
│   │       └── util.d.ts
│   └── web/
│       └── ...
├── legacy/
│   ├── build/
│   │   └── pdf.mjs                # Legacy entry (NO types!)
│   ├── image_decoders/
│   ├── web/
│   └── webpack.mjs
└── package.json                    # No exports, no typesVersions
```

## Recommended Fix Options

### Option 1: Add Local `.d.ts` Declaration (RECOMMENDED)

**What to do:** Create a type declaration file in your project that maps the legacy import to the existing types.

**File:** `src/types/pdfjs-dist-legacy.d.ts`
```typescript
declare module 'pdfjs-dist/legacy/build/pdf.mjs' {
  export * from 'pdfjs-dist';
}
```

Or more precisely, if you need specific exports:
```typescript
declare module 'pdfjs-dist/legacy/build/pdf.mjs' {
  import type { 
    getDocument, 
    GlobalWorkerOptions,
    PDFDocumentProxy,
    PDFPageProxy,
    // ... other types you use
  } from 'pdfjs-dist';
  
  export { getDocument, GlobalWorkerOptions, PDFDocumentProxy, PDFPageProxy };
}
```

**Make sure your tsconfig.json includes the declaration file:**
```json
{
  "compilerOptions": {
    "typeRoots": ["./src/types", "./node_modules/@types"]
  }
}
```

**Pros:**
- ✅ Preserves legacy import path (needed for older browser support or SSR compatibility)
- ✅ Full TypeScript type safety
- ✅ No changes to import statements in existing code
- ✅ Works with Next.js build process
- ✅ Types are accurate (same API as main entry)

**Cons:**
- ❌ Requires maintaining a local declaration file
- ❌ Must update if pdfjs-dist changes its API surface
- ❌ Doesn't solve the upstream problem (package should ship proper exports)

---

### Option 2: Change Import Path to Main Entry

**What to do:** Replace `pdfjs-dist/legacy/build/pdf.mjs` with `pdfjs-dist`.

```typescript
// Before (broken types):
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

// After (types work):
import { getDocument } from 'pdfjs-dist';
```

**Pros:**
- ✅ Types work out of the box (no `.d.ts` file needed)
- ✅ Simpler code, no workaround
- ✅ Officially supported import path
- ✅ Smaller bundle (non-legacy build)

**Cons:**
- ❌ **May break SSR in Next.js** — The main `build/pdf.mjs` uses modern JS features that may not be available in Node.js SSR environment
- ❌ The legacy build exists specifically for compatibility — removing it may cause runtime errors in certain environments
- ❌ If you specifically needed legacy for older browser support, you lose that
- ❌ May require additional Next.js configuration (`'use client'`, dynamic imports, etc.)

**When this works:**
- You're only doing client-side PDF rendering
- You configure Next.js to skip SSR for PDF components
- Your target browsers support modern JavaScript

---

### Option 3: Dynamic Import with Type Assertions

**What to do:** Use dynamic `import()` with type assertion or the `types` from main package.

```typescript
// Option 3a: Dynamic import with type assertion
const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs') as typeof import('pdfjs-dist');
const { getDocument, GlobalWorkerOptions } = pdfjsLib;

// Option 3b: Dynamic import with explicit types
import type { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

let pdfjs: { getDocument: typeof getDocument; GlobalWorkerOptions: typeof GlobalWorkerOptions };

if (typeof window !== 'undefined') {
  pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs') as any;
}

// Option 3c: Wrapper function with proper typing
async function loadPdfjs() {
  const mod = await import('pdfjs-dist/legacy/build/pdf.mjs');
  return mod as unknown as typeof import('pdfjs-dist');
}
```

**Pros:**
- ✅ Preserves legacy import path
- ✅ Avoids build-time TypeScript error
- ✅ Can conditionally load only on client side
- ✅ Works with Next.js code splitting

**Cons:**
- ❌ Loses strict type safety on the import itself (`as any` or `as typeof`)
- ❌ More verbose code
- ❌ Runtime errors possible if types don't match actual exports
- ❌ Dynamic import has different code-splitting behavior

---

### Option 4: Use `@types/pdfjs-dist` (Check Availability)

**What to do:** Install community type declarations if available.

```bash
npm install --save-dev @types/pdfjs-dist
```

**Note:** As of v6.0.227, pdfjs-dist ships its own types (`types/src/pdf.d.ts`), so `@types/pdfjs-dist` may conflict or be outdated. Check npm first.

**Pros:**
- ✅ May provide subpath type declarations
- ✅ Community maintained

**Cons:**
- ❌ May conflict with built-in types
- ❌ May be outdated for v6
- ❌ Doesn't guarantee legacy subpath support

---

### Option 5: TypeScript `paths` Mapping in tsconfig.json

**What to do:** Use TypeScript's `paths` configuration to map the legacy path.

```json
{
  "compilerOptions": {
    "paths": {
      "pdfjs-dist/legacy/build/pdf.mjs": ["./node_modules/pdfjs-dist/types/src/pdf.d.ts"],
      "pdfjs-dist/legacy/*": ["./node_modules/pdfjs-dist/types/*"]
    }
  }
}
```

**Pros:**
- ✅ No code changes needed
- ✅ Project-wide fix
- ✅ TypeScript understands the types

**Cons:**
- ❌ Only affects TypeScript compilation (bundler may still resolve differently)
- ❌ May need `tsconfig-paths` for runtime (Next.js handles this)
- ❌ Fragile — depends on exact path structure

---

## Recommendation Summary

| Option | Effort | Type Safety | SSR Safe | Recommended |
|--------|--------|-------------|----------|-------------|
| 1. Local `.d.ts` | Low | ✅ Full | ✅ Yes | ⭐ **Best** |
| 2. Change import | Low | ✅ Full | ⚠️ Maybe | If no SSR |
| 3. Dynamic import | Medium | ⚠️ Partial | ✅ Yes | If dynamic |
| 4. `@types/pdfjs-dist` | Low | ✅ Full | ✅ Yes | If available |
| 5. `paths` mapping | Low | ✅ Full | ✅ Yes | Alternative |

### Best Practice for Next.js

**Combine Option 1 + Option 3 for maximum safety:**

```typescript
// src/types/pdfjs-dist-legacy.d.ts
declare module 'pdfjs-dist/legacy/build/pdf.mjs' {
  export * from 'pdfjs-dist';
}

// src/lib/pdfjs.ts
import type { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

export async function loadPdfjs() {
  if (typeof window === 'undefined') return null;
  
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  return pdfjs;
}

// Usage in component:
'use client';

import { useEffect } from 'react';

export function PdfViewer() {
  useEffect(() => {
    loadPdfjs().then(pdfjs => {
      if (pdfjs) {
        pdfjs.GlobalWorkerOptions.workerSrc = '...';
        // Use pdfjs.getDocument(...)
      }
    });
  }, []);
}
```

## Official Resources

- **GitHub**: https://github.com/mozilla/pdf.js
- **npm**: https://www.npmjs.com/package/pdfjs-dist
- **Docs**: https://mozilla.github.io/pdf.js/
- **FAQ (browser support)**: https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions#faq-support
