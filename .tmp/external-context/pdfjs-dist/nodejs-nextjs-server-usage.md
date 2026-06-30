---
source: Mozilla pdf.js API docs, GitHub wiki, examples
library: pdfjs-dist
package: pdfjs-dist
topic: Node.js / Next.js server route usage
fetched: 2026-06-26
official_docs: https://mozilla.github.io/pdf.js/api/
github: https://github.com/mozilla/pdf.js
wiki: https://github.com/mozilla/pdf.js/wiki/Setup-pdf.js-in-a-website
---

# pdfjs-dist — Node.js / Next.js Server Route Usage

Current version: **6.x** (latest npm: `pdfjs-dist`). Node.js 22+ mostly supported (legacy build).

---

## 1. Installation

```bash
npm install pdfjs-dist
```

For server-side-only usage, no browser polyfills needed. Use the **legacy build** import path for Node.js compatibility:

```js
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
```

> **Source**: [Setup wiki](https://github.com/mozilla/pdf.js/wiki/Setup-pdf.js-in-a-website#npm) — "You can find a usage example at examples/node/getinfo.mjs"

---

## 2. getDocument — Loading from Buffers

### Signature

```ts
function getDocument(src: string | URL | TypedArray | ArrayBuffer | DocumentInitParameters): PDFDocumentLoadingTask
```

> **Source**: [API docs](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — `getDocument(src)`

### From Uint8Array (file upload buffer)

```js
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// In a Next.js API route: const buffer = Buffer.from(await file.arrayBuffer());
const uint8 = new Uint8Array(buffer);
const loadingTask = getDocument({ data: uint8 });
const pdf = await loadingTask.promise;
```

> **Source**: [API — DocumentInitParameters.data](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — "Binary PDF data. Use TypedArrays (Uint8Array) to improve the memory usage."

**Important**: TypedArrays are **transferred** to the worker-thread (takes ownership). The buffer is no longer usable after passing to `getDocument`.

### From Base64

```js
// If PDF data is BASE64-encoded, decode first:
const binary = atob(base64String);
const uint8 = new Uint8Array(binary.length);
for (let i = 0; i < binary.length; i++) {
  uint8[i] = binary.charCodeAt(i);
}
const loadingTask = getDocument({ data: uint8 });
```

> **Source**: [FAQ — Can I specify a different PDF](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions) — "If you have base64 encoded data, please decode it first — not all browsers have atob or data URI scheme support. The base64 conversion operation uses more memory, so we recommend delivering raw PDF data as typed array in first place."

**Node.js note**: `atob` is available globally in Node.js 16+. Alternatively use `Buffer.from(base64, 'base64')`.

### From URL

```js
const loadingTask = getDocument("https://example.com/file.pdf");
// or: getDocument({ url: "https://example.com/file.pdf", httpHeaders: { ... } });
```

---

## 3. Worker Setup / Disable Worker in Node.js

pdfjs-dist uses a **web worker** (`pdf.worker.js`) by default for parsing. In Node.js server environments, the worker setup differs from browsers.

### Option A: Let pdfjs-dist handle it (recommended)

When using the `legacy/build/pdf.mjs` import, pdfjs-dist auto-detects Node.js and uses `PDFNodeStream` internally. No explicit worker configuration needed for basic text extraction.

### Option B: Disable the worker (if causing issues)

```js
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";

// Disable worker — runs parsing on main thread
GlobalWorkerOptions.workerSrc = "";

// Or set workerPort to null-like
// GlobalWorkerOptions.workerPort = null;
```

> **Source**: [API source — api.js](https://github.com/mozilla/pdf.js/blob/master/src/display/api.js) — Worker is created via `PDFWorker.create()` when no explicit worker is provided.

### Option C: Custom worker path (webpack/bundler scenarios)

```js
import { GlobalWorkerOptions } from "pdfjs-dist";
GlobalWorkerOptions.workerSrc = "/path/to/pdf.worker.mjs";
```

> **Source**: [Webpack example](https://github.com/mozilla/pdf.js/blob/master/examples/webpack/webpack.config.js) — Worker is built as a separate entry: `"pdf.worker": "pdfjs-dist/build/pdf.worker.mjs"`

---

## 4. Password-Protected PDFs

### Passing password upfront

```js
const loadingTask = getDocument({
  data: uint8,
  password: "mypassword",
});
```

> **Source**: [API — DocumentInitParameters.password](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — "For decrypting password-protected PDFs."

### Interactive password callback

```js
const loadingTask = getDocument({ data: uint8 });

loadingTask.onPassword = (updatePassword, reason) => {
  // reason: PasswordResponses.NEED_PASSWORD (1) or PasswordResponses.INCORRECT_PASSWORD (2)
  if (reason === 1) {
    updatePassword(prompt("Enter password:"));
  } else {
    updatePassword(prompt("Wrong password. Try again:"));
  }
};
```

> **Source**: [API — PDFDocumentLoadingTask.onPassword](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — "Callback to request a password if a wrong or no password was provided. The callback receives two parameters: a function that should be called with the new password, and a reason (see PasswordResponses)."

### Error handling for encrypted PDFs

```js
try {
  const loadingTask = getDocument({ data: uint8, password: "" });
  const pdf = await loadingTask.promise;
} catch (err) {
  if (err.name === "PasswordException") {
    // Password required — err.code === 1 (NEED_PASSWORD) or 2 (INCORRECT_PASSWORD)
    console.error("PDF is password-protected:", err.message);
  } else {
    console.error("Failed to load PDF:", err);
  }
}
```

---

## 5. Error Handling (General)

### PDFDocumentLoadingTask.promise rejection

```js
const loadingTask = getDocument({ data: uint8 });
loadingTask.promise.then(
  (pdf) => { /* success */ },
  (err) => { console.error("Load error:", err); }
);
```

### Common error types

| Error | Cause |
|-------|-------|
| `PasswordException` | PDF is encrypted, no/wrong password |
| `InvalidPDFException` | Corrupted or invalid PDF data |
| `MissingPDFException` | PDF file not found at URL |
| `UnexpectedResponseException` | Server returned unexpected HTTP response |
| `AbortException` | Loading was aborted via `loadingTask.destroy()` |

### stopAtErrors option

```js
const loadingTask = getDocument({
  data: uint8,
  stopAtErrors: true, // default: false — reject promises on parse errors
});
```

> **Source**: [API — DocumentInitParameters.stopAtErrors](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — "Reject certain promises, e.g. getOperatorList, getTextContent, and RenderTask, when the associated PDF data cannot be successfully parsed, instead of attempting to recover whatever possible of the data."

### Cleanup

Always clean up after processing:

```js
const pdf = await loadingTask.promise;
// ... process pages ...
pdf.cleanup(); // Release page resources
// Or for full cleanup:
await loadingTask.destroy();
```

> **Source**: [API — PDFDocumentProxy.cleanup()](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — "Cleans up resources allocated by the document on both the main and worker threads. NOTE: Do not call this method when rendering is currently ongoing."

---

## 6. Extracting Text Content Page by Page

### Official Node.js example pattern

```js
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

async function extractText(pdfBuffer) {
  const loadingTask = getDocument({ data: new Uint8Array(pdfBuffer) });
  const pdf = await loadingTask.promise;

  const numPages = pdf.numPages;
  const pages = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // content.items = Array<TextItem> where each has .str (the text)
    const text = content.items.map((item) => item.str).join(" ");
    pages.push({ page: pageNum, text });

    page.cleanup(); // Release page resources
  }

  pdf.cleanup();
  return pages;
}
```

> **Source**: [Official Node.js example](https://github.com/mozilla/pdf.js/blob/master/examples/node/getinfo.mjs) — "Basic node example that prints document metadata and text content."

### TextContent structure

```ts
interface TextContent {
  items: Array<TextItem | TextMarkedContent>;
  styles: Record<string, TextStyle>;
  lang: string | null;
}

interface TextItem {
  str: string;      // The actual text content
  dir: string;      // 'ltr', 'rtl', or 'ttb'
  transform: number[]; // Transformation matrix [scaleX, shearX, shearY, scaleY, translateX, translateY]
  width: number;    // Width in device space
  height: number;   // Height in device space
  fontName: string; // PDF.js internal font name
  hasEOL: boolean;  // Whether followed by line-break
}
```

> **Source**: [API — getTextContentParameters / TextContent](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) — Full type definitions for TextItem, TextStyle.

### Including line breaks / layout

```js
const content = await page.getTextContent();
const lines = [];
let currentLine = "";

for (const item of content.items) {
  if (item.hasEOL) {
    currentLine += item.str;
    lines.push(currentLine);
    currentLine = "";
  } else {
    currentLine += item.str;
  }
}
if (currentLine) lines.push(currentLine);
const textWithBreaks = lines.join("\n");
```

---

## 7. File Size Validation Implications

pdfjs-dist does **not** enforce file size limits. Key considerations:

- **Memory**: The entire PDF buffer is loaded into memory. Large files (100MB+) can cause OOM in serverless/edge environments.
- **`length` parameter**: You can pass `length` in `DocumentInitParameters` for progress reporting, but it's optional for buffer-based loading.
- **`maxImageSize`**: Limits rendering of embedded images (in pixels: width×height). Default: `-1` (no limit). Useful for text-only extraction to skip huge embedded images.
- **Serverless limits**: Vercel/Cloudflare Workers have body size limits (4.5MB on Vercel). Validate file size **before** parsing.

```js
const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB
if (buffer.byteLength > MAX_PDF_SIZE) {
  throw new Error("PDF exceeds maximum allowed size");
}
```

---

## 8. Common Bundling Pitfalls

### Webpack — Worker must be separate entry

```js
// webpack.config.js
module.exports = {
  entry: {
    main: "./main.mjs",
    "pdf.worker": "pdfjs-dist/build/pdf.worker.mjs", // Separate entry!
  },
};
```

> **Source**: [Webpack example](https://github.com/mozilla/pdf.js/blob/master/examples/webpack/webpack.config.js)

### Next.js App Router — Server Components / Route Handlers

```js
// app/api/parse-pdf/route.ts
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("pdf");
  const buffer = Buffer.from(await file.arrayBuffer());

  const loadingTask = getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  // ... extract text ...
  await loadingTask.destroy();

  return Response.json({ pages: /* ... */ });
}
```

### Common issues

1. **Version mismatch**: `pdf.js` and `pdf.worker.js` must be the exact same version. Error: "The API version 'a.b.c' does not match the Worker version 'x.y.z'". Use only the pdfjs-dist package (both bundled together).

   > **Source**: [FAQ — Version mismatch](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions#reasons-for-the-error-the-api-version-abc-does-not-match-the-worker-version-xyz)

2. **Minifier breaks PDF.js**: Other minifiers might break PDF.js if advanced options are used. Use Terser or keep class/function names intact.

   > **Source**: [FAQ — Minified versions](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions#minified)

3. **Legacy vs Modern build**: Use `pdfjs-dist/legacy/build/pdf.mjs` in Node.js. The default `pdfjs-dist/build/pdf.mjs` targets modern browsers and may fail in Node.js.

4. **Canvas/OffscreenCanvas not available**: In Node.js, `disableFontFace` defaults to `true`, `isOffscreenCanvasSupported` defaults to `false`, `useSystemFonts` defaults to `false`. These are auto-detected — no manual config needed for text extraction.

   > **Source**: [API source — api.js defaults](https://github.com/mozilla/pdf.js/blob/master/src/display/api.js) — Node.js-specific defaults are set automatically.

5. **CMap files**: For non-Latin PDFs (CJK, Arabic, etc.), you may need to provide `cMapUrl` and `cMapPacked: true` pointing to the cMap files from pdfjs-dist:

   ```js
   getDocument({
     data: uint8,
     cMapUrl: "node_modules/pdfjs-dist/cmaps/",
     cMapPacked: true,
   });
   ```

6. **Corrupted PDFs**: PDF.js attempts to recover usable data from corrupted PDFs by default (`stopAtErrors: false`). If you need strict validation, set `stopAtErrors: true`.

   > **Source**: [FAQ — Corrupted PDFs](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions#i-know-that-my-pdfs-are-corrupted-will-pdfjs-attempt-to-display-it) — "PDF.js will attempt to recover usable PDF data (pages, content or fonts) and display the document."

---

## Minimal Complete Example (Next.js Route Handler)

```ts
// app/api/extract-pdf-text/route.ts
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

    // Size check
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large" }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const loadingTask = getDocument({
      data: new Uint8Array(buffer),
      stopAtErrors: true,
    });

    loadingTask.onPassword = (_update, _reason) => {
      throw new Error("Password-protected PDFs are not supported");
    };

    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
      page.cleanup();
    }

    await loadingTask.destroy();
    return NextResponse.json({ numPages: pdf.numPages, pages });
  } catch (err: any) {
    const message =
      err.name === "PasswordException"
        ? "Password-protected PDF"
        : err.name === "InvalidPDFException"
          ? "Invalid or corrupted PDF"
          : err.message || "Unknown error";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
```

---

## Source Links

| Resource | URL |
|----------|-----|
| API Reference | https://mozilla.github.io/pdf.js/api/ |
| Setup Wiki | https://github.com/mozilla/pdf.js/wiki/Setup-pdf.js-in-a-website |
| FAQ | https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions |
| Node.js Example | https://github.com/mozilla/pdf.js/blob/master/examples/node/getinfo.mjs |
| Webpack Example | https://github.com/mozilla/pdf.js/blob/master/examples/webpack/ |
| npm package | https://www.npmjs.com/package/pdfjs-dist |
| GitHub repo | https://github.com/mozilla/pdf.js |
