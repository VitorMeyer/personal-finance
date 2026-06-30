---
source: Official Mozilla pdf.js GitHub + api.js source
library: pdfjs-dist
package: pdfjs-dist
topic: Node.js/Next.js usage, password handling, worker setup, getDocument options, text extraction, error codes
fetched: 2026-06-27T00:00:00Z
official_docs: https://mozilla.github.io/pdf.js/api/
---

# pdfjs-dist — Node.js / Next.js Quick Reference

## Import (Node.js / Next.js API Routes)

```ts
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
```

Use the **legacy** build for Node.js. The non-legacy build assumes browser globals.

## Worker Setup

In Node.js, no web worker is needed. pdfjs-dist spawns a worker internally. Key defaults that change in Node:

| Option | Browser default | Node.js default |
|---|---|---|
| `disableFontFace` | `false` | `true` |
| `useSystemFonts` | `true` | `false` |
| `useWorkerFetch` | `true` | `false` |
| `isOffscreenCanvasSupported` | `true` | `false` |

You generally **do not** need to set `GlobalWorkerOptions.workerPort` in Node.

## getDocument Options (DocumentInitParameters)

```ts
const loadingTask = getDocument({
  data: new Uint8Array(buffer),        // PDF bytes (Buffer → Uint8Array)
  password: "optional-password",       // For encrypted PDFs
  cMapUrl: "node_modules/pdfjs-dist/cmaps/",
  cMapPacked: true,
  standardFontDataUrl: "node_modules/pdfjs-dist/standard_fonts/",
  // Node-specific overrides (usually auto-detected, but safe to set explicitly):
  disableFontFace: true,
  useWorkerFetch: false,
  isEvalSupported: true,
  useWasm: true,
  stopAtErrors: false,                 // true = reject on parse errors; false = try to recover
  enableXfa: false,                    // true = render XFA forms
});
```

### Key Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `data` | `Uint8Array \| ArrayBuffer \| string` | — | PDF binary data. Use `Uint8Array` for best perf. |
| `url` | `string \| URL` | — | Alternative to `data`. Uses fetch/XHR. |
| `password` | `string` | `null` | Decryption password for protected PDFs. |
| `cMapUrl` | `string` | — | Path to CMap files for non-Latin text. |
| `cMapPacked` | `boolean` | `true` | Use binary-packed CMaps. |
| `standardFontDataUrl` | `string` | — | Path to standard font files. |
| `stopAtErrors` | `boolean` | `false` | `true` = reject promises on parse error. |
| `enableXfa` | `boolean` | `false` | Enable XFA form rendering. |
| `maxImageSize` | `number` | `-1` | Max image pixels. `-1` = no limit. |
| `rangeChunkSize` | `number` | `65536` | Bytes per range request chunk. |

## Password Handling

### PasswordResponses Constants

```ts
import { PasswordResponses } from "pdfjs-dist/legacy/build/pdf.mjs";

PasswordResponses.NEED_PASSWORD      // 1 — PDF is encrypted, no password provided
PasswordResponses.INCORRECT_PASSWORD // 2 — Provided password was wrong
```

### Using onPassword Callback

```ts
const loadingTask = getDocument({ data: pdfBytes });

loadingTask.onPassword = (updatePassword, reason) => {
  if (reason === PasswordResponses.NEED_PASSWORD) {
    updatePassword("the-password");
  } else if (reason === PasswordResponses.INCORRECT_PASSWORD) {
    updatePassword("retry-password");
  }
};

const pdf = await loadingTask.promise;
```

Or pass `password` directly in `getDocument()` options (see above). If the password is wrong, `onPassword` fires. If no `onPassword` is set, the promise rejects with a `PasswordException`.

## Text Extraction

```ts
const pdf = await loadingTask.promise;
const numPages = pdf.numPages;

for (let i = 1; i <= numPages; i++) {
  const page = await pdf.getPage(i);
  const textContent = await page.getTextContent();

  // textContent.items = Array<TextItem | TextMarkedContent>
  const pageText = textContent.items
    .filter((item): item is TextItem => "str" in item)
    .map(item => item.str)
    .join(" ");
}
```

### TextItem Shape

```ts
interface TextItem {
  str: string;          // The text content
  dir: string;          // "ltr" | "rtl" | "ttb"
  transform: number[];  // [scaleX, skewX, skewY, scaleY, translateX, translateY]
  width: number;        // Width in PDF units
  height: number;       // Height in PDF units
  fontName: string;     // Internal font name
  hasEOL: boolean;      // Followed by line break?
}
```

### getTextContent Parameters

```ts
page.getTextContent({
  includeMarkedContent: false,  // true = include TextMarkedContent items
  disableNormalization: false,  // true = skip Unicode normalization in worker
});
```

## Error Classes & Codes

```ts
import {
  PasswordException,        // .code = PasswordResponses value
  InvalidPDFException,      // Malformed/corrupt PDF
  ResponseException,        // Network error (.status, .missing)
  FormatError,              // PDF parsing error
  AbortException,           // Task cancelled
  UnknownErrorException,    // Unexpected error (.details)
} from "pdfjs-dist/legacy/build/pdf.mjs";
```

### Catching Errors

```ts
try {
  const pdf = await getDocument({ data: pdfBytes }).promise;
  // ...
} catch (err) {
  if (err.name === "PasswordException") {
    // err.code === 1 → needs password
    // err.code === 2 → wrong password
  } else if (err.name === "InvalidPDFException") {
    // Corrupt or invalid PDF
  } else if (err.name === "ResponseException") {
    // err.status = HTTP status, err.missing = true if 404
  }
}
```

## Next.js API Route Integration Pattern

```ts
// app/api/extract-pdf/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDocument, PasswordResponses } from "pdfjs-dist/legacy/build/pdf.mjs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("pdf") as File;
  const password = formData.get("password") as string | null;

  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);

  const loadingTask = getDocument({
    data,
    password: password || undefined,
    cMapUrl: "node_modules/pdfjs-dist/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "node_modules/pdfjs-dist/standard_fonts/",
  });

  loadingTask.onPassword = (updatePassword, reason) => {
    if (reason === PasswordResponses.NEED_PASSWORD) {
      return NextResponse.json({ error: "Password required" }, { status: 401 });
    }
  };

  try {
    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      pages.push(tc.items.filter((x): x is any => "str" in x).map(x => x.str).join(" "));
    }

    return NextResponse.json({ pages });
  } catch (err: any) {
    if (err.name === "PasswordException") {
      return NextResponse.json({ error: "Invalid password" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to parse PDF" }, { status: 422 });
  }
}
```

## CMap / Font Files Location

Ensure these exist in your deployed environment:

```
node_modules/pdfjs-dist/cmaps/           ← CMap files for non-Latin encodings
node_modules/pdfjs-dist/standard_fonts/  ← Standard 14 PDF fonts
```

If using a monorepo or custom path, adjust `cMapUrl` and `standardFontDataUrl` accordingly. For serverless (Vercel/AWS Lambda), you may need to copy these to a public/static directory or bundle them.

## Cleanup

```ts
await pdf.cleanup();       // Free page resources (call after processing each page)
await loadingTask.destroy(); // Destroy worker and document (call when fully done)
```
