---
source: Context7 API + Mozilla/pdf.js GitHub
library: pdfjs-dist
package: pdfjs-dist
topic: Node.js/Next.js server usage
fetched: 2026-06-26
official_docs: https://mozilla.github.io/pdf.js/api/
github: https://github.com/mozilla/pdf.js
---

# pdfjs-dist — Node.js / Next.js Server Usage

## Installation & Version Considerations

```bash
npm install pdfjs-dist
```

- **Node.js requirement**: `>=22.13.0 || >=24` (from package.json engines field)
- **Package name**: `pdfjs-dist` (the npm pre-built distribution of PDF.js)
- **Version note**: Use 4.x+ for ESM (`legacy/build/pdf.mjs`) support. The `legacy` build is recommended for Node.js server environments as it includes polyfills and compatibility shims.

## Import Path — Legacy Build (Node.js / Server)

For Node.js server environments, use the **legacy** build:

```javascript
// ESM
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// CommonJS alternative (if available in your version)
const { getDocument } = require("pdfjs-dist/legacy/build/pdf.js");
```

**Why legacy?** The legacy build includes necessary polyfills for environments without full browser APIs. The non-legacy `pdfjs-dist/build/pdf.mjs` may fail in Node.js due to missing browser globals.

## getDocument with Uint8Array / Base64

### From Uint8Array (preferred)

```javascript
import fs from "fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const data = new Uint8Array(fs.readFileSync("path/to/file.pdf"));

const loadingTask = getDocument({ data });
const pdfDocument = await loadingTask.promise;
```

### From Base64

```javascript
// Decode base64 to Uint8Array first
const base64String = "JVBERi0xLjcK...";
const binaryString = atob(base64String);
const bytes = new Uint8Array(binaryString.length);
for (let i = 0; i < binaryString.length; i++) {
  bytes[i] = binaryString.charCodeAt(i);
}

const loadingTask = getDocument({ data: bytes });
const pdfDocument = await loadingTask.promise;
```

**Note from source**: "If PDF data is BASE64-encoded, use `atob()` to convert it to a binary string first." Use `Uint8Array` for best memory efficiency. TypedArrays will be **transferred** to the worker thread (taking ownership).

### getDocument Parameters (DocumentInitParameters)

| Parameter | Type | Description |
|-----------|------|-------------|
| `data` | `TypedArray \| ArrayBuffer \| Array<number> \| string` | Binary PDF data. Uint8Array preferred. |
| `url` | `string \| URL` | URL of the PDF file |
| `password` | `string` | For decrypting password-protected PDFs |
| `cMapUrl` | `string` | URL to Adobe CMap files (trailing slash) |
| `cMapPacked` | `boolean` | Whether CMaps are binary packed (default: `true`) |
| `standardFontDataUrl` | `string` | URL to standard font files (trailing slash) |
| `isEvalSupported` | `boolean` | Allow JS eval for PDF functions (default: `true`) |
| `useSystemFonts` | `boolean` | Fallback to system fonts (default: `false` in Node.js) |
| `disableFontFace` | `boolean` | Disable @font-face (default: `true` in Node.js) |
| `isOffscreenCanvasSupported` | `boolean` | (default: `false` in Node.js) |
| `isImageDecoderSupported` | `boolean` | (default: `false` in Node.js) |
| `stopAtErrors` | `boolean` | Reject promises on parse errors (default: `false`) |
| `enableXfa` | `boolean` | Render XFA forms (default: `false`) |
| `verbosity` | `number` | Logging level from `VerbosityLevel` |

### Node.js Environment Defaults

When running in Node.js, pdfjs-dist automatically:
- Uses `NodeCanvasFactory`, `NodeFilterFactory`, `NodeCMapReaderFactory`, `NodeStandardFontDataFactory`
- Sets `disableFontFace = true`
- Sets `useSystemFonts = false`
- Sets `isOffscreenCanvasSupported = false`
- Sets `isImageDecoderSupported = false`
- Sets `useWorkerFetch = false`

## Password Handling & Error Codes

### PasswordResponses Constants

```javascript
import { PasswordResponses } from "pdfjs-dist/legacy/build/pdf.mjs";

PasswordResponses.NEED_PASSWORD;    // 1
PasswordResponses.INCORRECT_PASSWORD; // 2
```

### PasswordException

Thrown when a password-protected PDF is encountered:

```javascript
import { PasswordException } from "pdfjs-dist/legacy/build/pdf.mjs";

// PasswordException has:
// - message: string
// - name: "PasswordException"
// - code: number (1 = NEED_PASSWORD, 2 = INCORRECT_PASSWORD)
```

### onPassword Callback

```javascript
const loadingTask = getDocument({
  data: pdfBytes,
  password: "optional-initial-password",
});

loadingTask.onPassword = (callback, reason) => {
  if (reason === PasswordResponses.NEED_PASSWORD) {
    // PDF requires a password — call callback with the password
    callback("the-password");
  } else if (reason === PasswordResponses.INCORRECT_PASSWORD) {
    // Previous password was wrong — call callback with new attempt
    callback("retry-password");
  }
};

try {
  const pdf = await loadingTask.promise;
} catch (err) {
  if (err.name === "PasswordException") {
    if (err.code === PasswordResponses.NEED_PASSWORD) {
      console.error("PDF requires a password");
    } else if (err.code === PasswordResponses.INCORRECT_PASSWORD) {
      console.error("Incorrect password provided");
    }
  }
}
```

### Other Exception Types

```javascript
import {
  PasswordException,   // name: "PasswordException", code: 1|2
  InvalidPDFException, // name: "InvalidPDFException" — malformed PDF
  AbortException,      // name: "AbortException" — task cancelled
  UnknownErrorException, // name: "UnknownErrorException", details: any
  FormatError,         // name: "FormatError" — PDF parsing error
  ResponseException,   // name: "ResponseException", status, missing
} from "pdfjs-dist/legacy/build/pdf.mjs";
```

## Text Extraction

```javascript
const pdfDocument = await loadingTask.promise;
const numPages = pdfDocument.numPages;

for (let pageNum = 1; pageNum <= numPages; pageNum++) {
  const page = await pdfDocument.getPage(pageNum);
  const textContent = await page.getTextContent();

  // textContent.items — Array of TextItem or TextMarkedContent
  // textContent.styles — Object<string, TextStyle>
  // textContent.lang — string | null

  const pageText = textContent.items
    .map((item) => item.str)
    .join(" ");

  console.log(`Page ${pageNum}: ${pageText}`);

  page.cleanup(); // IMPORTANT: free page resources
}
```

### TextItem Shape

```typescript
interface TextItem {
  str: string;        // The text content
  dir: string;        // 'ltr', 'rtl', or 'ttb'
  transform: number[]; // Transformation matrix [a, b, c, d, e, f]
  width: number;      // Width in device space
  height: number;     // Height in device space
  fontName: string;   // Font name (may be PDF internal name)
  hasEOL: boolean;    // Whether followed by line-break
}
```

### TextStyle Shape

```typescript
interface TextStyle {
  ascent: number;
  descent: number;
  vertical: boolean;
  fontFamily: string;
}
```

### getTextContent Options

```javascript
const textContent = await page.getTextContent({
  includeMarkedContent: false, // Include marked content items
  disableNormalization: false, // Skip text normalization in worker
});
```

## Cleanup & Destroy

### Page Cleanup

```javascript
// Call after done with a page to free resources
page.cleanup();
```

### Document Destroy

```javascript
// Destroy document and terminate worker
await pdfDocument.destroy();

// Or destroy via loading task
await loadingTask.destroy();
```

### PDFDocumentLoadingTask.destroy()

Destroys the loading task, aborting all network requests and the worker. Returns a promise that resolves when destruction is complete. Sets `destroyed = true` and cleans up `_transport` and `_worker`.

### PDFDocumentProxy.cleanup()

```javascript
// Cleans up resources on both main and worker threads
// NOTE: Do NOT call while rendering is ongoing
pdfDocument.cleanup(keepLoadedFonts = false);
```

### PDFPageProxy Internal Cleanup

The `_destroy()` method on page proxy:
- Sets `destroyed = true`
- Cancels all render tasks
- Aborts operator lists
- Clears object store
- Returns `Promise.all(waitOn)` for pending renders

## TypeScript Import Types

pdfjs-dist ships with TypeScript declarations. Key types:

```typescript
// Main entry point types
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  PDFPageProxy,
  RenderTask,
  PageViewport,
  OnProgressParameters,
} from "pdfjs-dist";

// Shared utility types
import type {
  PasswordResponses,
  PasswordException,
  AbortException,
  InvalidPDFException,
  UnknownErrorException,
  FormatError,
  ResponseException,
  VerbosityLevel,
  PermissionFlag,
} from "pdfjs-dist/types/src/shared/util";

// API types
import type {
  DocumentInitParameters,
  TextContent,
  TextItem,
  TextStyle,
  RefProxy,
} from "pdfjs-dist/types/src/display/api";
```

### getDocument Signature

```typescript
function getDocument(
  src: string | URL | TypedArray | ArrayBuffer | DocumentInitParameters
): PDFDocumentLoadingTask;
```

## Complete Server-Side Pattern (Next.js Compatible)

```typescript
import { getDocument, PasswordResponses } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy } from "pdfjs-dist";

const MAX_PDF_SIZE = 5 * 1024 * 1024; // 5 MB

interface ExtractResult {
  text: string;
  pageCount: number;
}

class PdfSizeError extends Error {
  constructor(public size: number) {
    super(`PDF exceeds maximum size of ${MAX_PDF_SIZE} bytes`);
    this.name = "PdfSizeError";
  }
}

class PdfPasswordError extends Error {
  constructor(public code: number) {
    super(
      code === PasswordResponses.NEED_PASSWORD
        ? "PDF requires a password"
        : "Incorrect PDF password"
    );
    this.name = "PdfPasswordError";
  }
}

class PdfParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfParseError";
  }
}

export async function extractPdfText(
  input: Uint8Array | string // Uint8Array or base64 string
): Promise<ExtractResult> {
  // Decode base64 if needed
  const bytes: Uint8Array =
    typeof input === "string"
      ? Uint8Array.from(atob(input), (c) => c.charCodeAt(0))
      : input;

  // Reject >5 MB before parsing
  if (bytes.length > MAX_PDF_SIZE) {
    throw new PdfSizeError(bytes.length);
  }

  let pdf: PDFDocumentProxy | null = null;

  try {
    const loadingTask = getDocument({ data: bytes });

    loadingTask.onPassword = (_callback, reason) => {
      throw new PdfPasswordError(reason);
    };

    pdf = await loadingTask.promise;

    const textParts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(" ");
      if (pageText.trim()) {
        textParts.push(pageText);
      }
      page.cleanup();
    }

    if (textParts.length === 0) {
      throw new PdfParseError("No text content found in PDF");
    }

    return {
      text: textParts.join("\n\n"),
      pageCount: pdf.numPages,
    };
  } catch (err: any) {
    // Re-throw our custom errors
    if (
      err.name === "PdfSizeError" ||
      err.name === "PdfPasswordError" ||
      err.name === "PdfParseError"
    ) {
      throw err;
    }

    // Map pdfjs-dist errors
    if (err.name === "PasswordException") {
      throw new PdfPasswordError(err.code);
    }
    if (err.name === "InvalidPDFException") {
      throw new PdfParseError("Invalid or corrupted PDF file");
    }
    if (err.name === "FormatError") {
      throw new PdfParseError("Malformed PDF structure");
    }

    throw new PdfParseError(`PDF extraction failed: ${err.message}`);
  } finally {
    // Always clean up
    if (pdf) {
      await pdf.destroy().catch(() => {});
    }
  }
}
```

## Key Gotchas for Node.js / Next.js

1. **Use `legacy/build/pdf.mjs`** — the standard build may fail with missing browser globals
2. **Node.js >= 22.13.0** required for pdfjs-dist 4.x+
3. **TypedArrays are transferred** — once passed to `getDocument`, the original `Uint8Array` is neutered. Clone it if you need the original data.
4. **Always call `page.cleanup()`** after extracting text from each page
5. **Always call `pdf.destroy()`** in `finally` block to terminate the worker
6. **No web workers in Node.js** — pdfjs-dist uses synchronous parsing in Node.js
7. **cMap files** — if your PDF uses non-standard CMaps, configure `cMapUrl` and `cMapPacked`
8. **Error names** — check `err.name` (not `instanceof`) for pdfjs-dist exceptions
9. **Password errors** — the `onPassword` callback approach throws if not handled; in server contexts, just throw immediately
10. **Empty PDFs** — `getTextContent()` returns `{ items: [] }` for pages with no extractable text (scanned images). Check `items.length`.
