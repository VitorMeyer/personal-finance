---
source: Context7 API + Mozilla pdf.js source (master)
library: pdfjs-dist
package: pdfjs-dist
topic: Node/Next.js server-side extraction diagnostics
fetched: 2026-06-27T00:00:00Z
official_docs: https://github.com/mozilla/pdf.js
---

# pdfjs-dist Server-Side Node/Next.js Extraction Guide

## 1. Correct Import Path (Legacy Build)

**v6.x (current):** The legacy build lives at:
```js
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
```

**Why legacy?** The `node_utils.js` source contains this guard:
```js
if (isNodeJS) {
  if (typeof PDFJSDev === "undefined" || PDFJSDev.test("SKIP_BABEL")) {
    warn("Please use the `legacy` build in Node.js environments.");
  }
}
```
The legacy build transpiles modern JS features that Node may not support and bundles the Node-specific factories. The non-legacy `build/pdf.mjs` may fail with syntax errors or missing polyfills in certain Node versions.

**v2.x/v3.x (older):** Used `pdfjs-dist/legacy/build/pdf.js` (CommonJS) or `pdfjs-dist/build/pdf.js`.

---

## 2. Worker Configuration — THE #1 Node Failure Point

### Problem
pdfjs-dist spawns a Web Worker by default. **Node.js has no `Worker` constructor** (until Node 22+ with `--experimental-worker`). This causes:
- `ReferenceError: Worker is not defined`
- `Error: Invalid workerPort type`
- Silent hang on `loadingTask.promise`

### Solution: Disable Worker (v6.x)

In v6.x, there is **no `disableWorker` option** on `getDocument()`. The old v2.x `disableWorker: true` does NOT work.

Instead, pass a `null` worker or use `GlobalWorkerOptions`:

```js
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";

// Option A: Set workerPort to null (prevents worker spawn)
GlobalWorkerOptions.workerPort = null;

// Option B: Pass a fake worker via the `worker` option
// In v6.x, PDFWorker.create() checks for isNodeJS and uses
// a fake in-process worker automatically in the GENERIC build.
```

**Critical source insight** from `api.js`:
```js
const CanvasFactory =
  src.CanvasFactory ||
  (typeof PDFJSDev !== "undefined" && PDFJSDev.test("GENERIC") && isNodeJS
    ? NodeCanvasFactory
    : DOMCanvasFactory);
```
The GENERIC build (which `pdfjs-dist` publishes) auto-detects Node.js and selects `NodeCanvasFactory`. But the **worker** still needs attention.

### v2.x/v3.x Pattern (if on older version)
```js
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.js");
pdfjsLib.GlobalWorkerOptions.workerSrc = ""; // empty string
// Or use the old disableWorker:
const loadingTask = pdfjsLib.getDocument({ data, disableWorker: true });
```

---

## 3. getDocument Options for Node.js

From the source `DocumentInitParameters` typedef:

```js
const loadingTask = getDocument({
  data: new Uint8Array(buffer),      // PDF bytes (NOT ArrayBuffer directly in older versions)
  
  // Font/CMap paths — REQUIRED if PDF uses non-standard fonts
  cMapUrl: "/path/to/node_modules/pdfjs-dist/cmaps/",
  cMapPacked: true,
  standardFontDataUrl: "/path/to/node_modules/pdfjs-dist/standard_fonts/",
  
  // Node.js defaults (auto-set by GENERIC build):
  // - disableFontFace: true (uses built-in renderer)
  // - useSystemFonts: false
  // - useWorkerFetch: false
  // - isOffscreenCanvasSupported: false
  // - isImageDecoderSupported: false
  
  // Optional: override canvas factory for custom rendering
  // CanvasFactory: MyCustomCanvasFactory,
  
  verbosity: 5,  // 0=errors, 1=warnings, 5=info (for debugging)
});
```

### Key Defaults That Differ in Node.js

| Option | Browser Default | Node.js Default |
|--------|----------------|-----------------|
| `disableFontFace` | `false` | `true` |
| `useSystemFonts` | `true` | `false` |
| `useWorkerFetch` | `true` | `false` |
| `isOffscreenCanvasSupported` | `true` | `false` |
| `isImageDecoderSupported` | `true` | `false` |

---

## 4. DOMMatrix / Path2D / Canvas Issues

### The Problem
From `node_utils.js`:
```js
if (!globalThis.DOMMatrix) {
  if (canvas?.DOMMatrix) {
    globalThis.DOMMatrix = canvas.DOMMatrix;
  } else {
    warn("Cannot polyfill `DOMMatrix`, rendering may be broken.");
  }
}
if (!globalThis.Path2D) {
  if (canvas?.Path2D) {
    globalThis.Path2D = canvas.Path2D;
  } else {
    warn("Cannot polyfill `Path2D`, rendering may be broken.");
  }
}
```

### Diagnosis
If you see `"Cannot polyfill DOMMatrix, rendering may be broken"` or `"Cannot polyfill Path2D"`:
1. `@napi-rs/canvas` is not installed
2. OR `process.getBuiltinModule("module").createRequire()` failed

### Fix
```bash
npm install @napi-rs/canvas
```

If you only need **text extraction** (no rendering), you don't need canvas. But the warning will still appear.

### Manual Polyfill (if @napi-rs/canvas not available)
```js
// Before getDocument():
import { DOMMatrix } from "some-dommatrix-polyfill";
globalThis.DOMMatrix ??= DOMMatrix;
```

---

## 5. Common Node.js Errors & Fixes

### `Error: "Cannot access the \`require\` function"`
**Cause:** ESM context without `createRequire` available, or bundler stripped it.
**Fix:** Use Node.js >= 14, ensure you're not bundling server code with webpack/esbuild that replaces `require`.

### `Error: "Please use the legacy build in Node.js environments"`
**Cause:** Importing from `pdfjs-dist/build/pdf.mjs` instead of `pdfjs-dist/legacy/build/pdf.mjs`.
**Fix:** Change import path.

### `TypeError: canvasFactory.create is not a function`
**Cause:** CanvasFactory wasn't initialized or wrong factory passed.
**Fix:** Let the GENERIC build auto-select, or pass a proper factory:
```js
import { NodeCanvasFactory } from "pdfjs-dist/legacy/build/pdf.mjs";
// (may need different import depending on version)
```

### `Error: "getDocument - expected either data, range, or url parameter"`
**Cause:** Passed `data` as `ArrayBuffer` instead of `Uint8Array`, or `null`.
**Fix:**
```js
const data = new Uint8Array(fs.readFileSync("file.pdf"));
// NOT: fs.readFileSync("file.pdf") (returns Buffer, which extends Uint8Array but may cause issues in older versions)
```

### `Error: "Setting up fake worker failed"` or `"Cannot load script"`
**Cause:** `GlobalWorkerOptions.workerSrc` is set to a path that doesn't exist in Node.
**Fix:** Don't set `workerSrc` in Node.js. The legacy GENERIC build handles worker creation internally.

### `UnhandledPromiseRejection: Loading aborted`
**Cause:** `destroy()` called before `loadingTask.promise` resolved, or double-destroy.
**Fix:** Always await or catch `loadingTask.promise`:
```js
try {
  const doc = await loadingTask.promise;
  // ... use doc
} catch (err) {
  if (err?.name === "AbortException") {
    // loading was cancelled — this is expected if you called destroy()
  } else {
    throw err;
  }
} finally {
  await loadingTask.destroy();
}
```

---

## 6. Safe Logging / Debugging

### Set Verbosity
```js
import { setVerbosityLevel } from "pdfjs-dist/legacy/build/pdf.mjs";
setVerbosityLevel(5); // INFOS level
```

Levels: `0` = errors only, `1` = warnings, `5` = all info.

### Catch All Errors Safely
```js
const loadingTask = getDocument({ data, verbosity: 5 });

loadingTask.onProgress = ({ loaded, total }) => {
  console.log(`Loading: ${loaded}/${total} (${Math.round(loaded/total*100)}%)`);
};

try {
  const doc = await loadingTask.promise;
  console.log(`Pages: ${doc.numPages}`);
  console.log(`Fingerprints: ${doc.fingerprints}`);
  
  const metadata = await doc.getMetadata();
  console.log("Metadata:", metadata.info);
  
  // Extract text
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const textContent = await page.getTextContent();
    const text = textContent.items.map(item => item.str).join(" ");
    console.log(`Page ${i}: ${text.substring(0, 100)}...`);
    page.cleanup(); // release memory
  }
} catch (err) {
  console.error("PDF Error:", err.name, err.message, err.details);
} finally {
  await loadingTask.destroy();
}
```

### Error Types from Source
- `PasswordException` — PDF is encrypted
- `InvalidPDFException` — Corrupt/invalid PDF
- `UnknownErrorException` — Catch-all with `.details`
- `FormatError` — Parse error
- `AbortException` — Operation cancelled
- `ResponseException` — Network/fetch failure

---

## 7. Next.js App Router Specifics

### Server Components / Route Handlers
```js
// app/api/extract-pdf/route.js
import { NextResponse } from "next/server";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import fs from "fs/promises";

GlobalWorkerOptions.workerPort = null;

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("pdf");
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);

  const loadingTask = getDocument({
    data,
    cMapUrl: "./node_modules/pdfjs-dist/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "./node_modules/pdfjs-dist/standard_fonts/",
  });

  try {
    const doc = await loadingTask.promise;
    const page = await doc.getPage(1);
    const textContent = await page.getTextContent();
    const text = textContent.items.map(item => item.str).join(" ");
    page.cleanup();
    return NextResponse.json({ text, pages: doc.numPages });
  } finally {
    await loadingTask.destroy();
  }
}
```

### Common Next.js Pitfalls
1. **Bundling:** Add `pdfjs-dist` to `serverComponentsExternalPackages` in `next.config.js`:
   ```js
   experimental: {
     serverComponentsExternalPackages: ["pdfjs-dist"],
   }
   ```
2. **Path resolution:** Use `path.join(process.cwd(), "node_modules/pdfjs-dist/cmaps/")` for absolute paths.
3. **Dynamic imports:** If the static import causes issues, use dynamic import:
   ```js
   const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
   ```

---

## 8. Version-Specific Notes

| Version | Import Path | Worker Flag | Canvas Dep |
|---------|-------------|-------------|------------|
| 6.x | `pdfjs-dist/legacy/build/pdf.mjs` | Auto-handled in GENERIC build | `@napi-rs/canvas` |
| 4.x-5.x | `pdfjs-dist/legacy/build/pdf.mjs` | `GlobalWorkerOptions` | `canvas` or `@napi-rs/canvas` |
| 3.x | `pdfjs-dist/legacy/build/pdf.js` | `GlobalWorkerOptions` | `canvas` (node-canvas) |
| 2.x | `pdfjs-dist/build/pdf.js` | `disableWorker: true` | `canvas` (node-canvas) |

---

## 9. Quick Diagnostic Checklist

- [ ] Importing from `legacy/build/pdf.mjs` (not `build/pdf.mjs`)?
- [ ] `GlobalWorkerOptions.workerPort = null` set before `getDocument()`?
- [ ] Data passed as `Uint8Array` (not raw `Buffer` or `ArrayBuffer`)?
- [ ] `cMapUrl` and `standardFontDataUrl` paths exist and are absolute?
- [ ] `@napi-rs/canvas` installed if doing rendering (not just extraction)?
- [ ] `serverComponentsExternalPackages` configured in Next.js?
- [ ] Error handling wraps `loadingTask.promise` in try/catch?
- [ ] `page.cleanup()` and `loadingTask.destroy()` called to free memory?

---

## Sources
- `src/display/api.js` — getDocument(), DocumentInitParameters, PDFDocumentLoadingTask
- `src/display/node_utils.js` — NodeCanvasFactory, DOMMatrix/Path2D polyfill
- `src/display/worker_options.js` — GlobalWorkerOptions
- `src/shared/util.js` — isNodeJS detection, VerbosityLevel, error classes
- `examples/node/pdf2png/pdf2png.mjs` — Official Node.js example
- npm: `pdfjs-dist@6.1.200`
