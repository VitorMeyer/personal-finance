---
source: Context7 API
library: next.js
package: vercel/next.js
topic: middleware-to-proxy migration in Next.js 16
fetched: 2026-06-29
official_docs: https://github.com/vercel/next.js/blob/canary/docs/01-app/03-api-reference/03-file-conventions/proxy.mdx
---

# Next.js 16: `middleware.ts` → `proxy.ts` Migration

## File Rename

```bash
mv middleware.ts proxy.ts
# or
mv middleware.js proxy.js
```

## Export Function Rename

The named export `middleware` is deprecated. Rename to `proxy`:

```typescript
// Before (deprecated)
export function middleware(request: NextRequest) { ... }

// After (Next.js 16+)
export function proxy(request: NextRequest) { ... }
```

## Full Proxy File Example

```typescript
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  return NextResponse.redirect(new URL('/home', request.url))
}

export const config = {
  matcher: '/about/:path*',
}
```

## Config Matcher Behavior

`export const config = { matcher }` works same as before. No changes needed to matcher syntax.

## Runtime Constraint

**Edge runtime NOT supported in `proxy`.** Proxy runtime is always `nodejs`, cannot be configured.

If you need edge runtime (e.g., next-intl middleware), keep using `middleware.ts`. The deprecated file still works.

## Codemod

```bash
npx @next/codemod@latest middleware-to-proxy .
```

### What the codemod does:

| Old | New |
|-----|-----|
| `middleware.<ext>` file | → `proxy.<ext>` |
| `export function middleware` | → `export function proxy` |
| `middlewarePrefetch` config | → `proxyPrefetch` |
| `middlewareClientMaxBodySize` | → `proxyClientMaxBodySize` |
| `externalMiddlewareRewritesResolve` | → `externalProxyRewritesResolve` |
| `skipMiddlewareUrlNormalize` | → `skipProxyUrlNormalize` |

## Test Import Implications

- Update test imports: if tests import `{ middleware }` from the file, change to `{ proxy }`
- If tests reference file path `./middleware`, update to `./proxy`
- Mocking patterns: `jest.mock('./middleware')` → `jest.mock('./proxy')`

## Key Notes

- `middleware.js` file convention deprecated but still functional in Next.js 16
- Only file name + export name changed; all original functionality preserved
- `NextRequest` / `NextResponse` types unchanged
