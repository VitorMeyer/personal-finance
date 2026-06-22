---
source: Next.js Documentation
library: nextjs
package: nextjs
topic: middleware-cookies-headers
fetched: 2026-06-17T00:00:00Z
official_docs: https://nextjs.org/docs/app/building-your-application/routing/middleware
---

# Next.js Middleware/Proxy - Cookies & Headers

## Overview

Next.js `middleware.ts` (renamed to `proxy.ts` in v16) runs before routes are rendered. Useful for authentication, CSRF protection, and request validation.

**Note**: As of Next.js 16, `middleware` is deprecated and renamed to `proxy`. The function must be exported as `proxy` or default export.

## Cookie Operations in Middleware/Proxy

### Reading Cookies

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  // Get single cookie
  const csrfCookie = request.cookies.get('csrf_token');
  // Returns: { name: 'csrf_token', value: 'abc123', Path: '/' }

  // Get all cookies
  const allCookies = request.cookies.getAll();

  // Check if cookie exists
  const hasCookie = request.cookies.has('csrf_token');

  // Delete cookie
  request.cookies.delete('csrf_token');
}
```

### Setting Cookies on Response

```typescript
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Set cookie with options
  response.cookies.set('csrf_token', 'value', {
    secure: true,
    httpOnly: false,  // Must be false for CSRF double-submit
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24  // 24 hours
  });

  // Or using object syntax
  response.cookies.set({
    name: 'csrf_token',
    value: 'value',
    secure: true,
    httpOnly: false,
    sameSite: 'strict',
    path: '/'
  });

  return response;
}
```

### Cookie Options

| Option | Type | Description |
|--------|------|-------------|
| `name` | String | Cookie name |
| `value` | String | Cookie value |
| `expires` | Date | Exact expiration date |
| `maxAge` | Number | Lifespan in seconds |
| `domain` | String | Domain scope |
| `path` | String, default: `'/'` | Path scope |
| `secure` | Boolean | HTTPS only |
| `httpOnly` | Boolean | Server-only access |
| `sameSite` | Boolean, `'lax'`, `'strict'`, `'none'` | Cross-site behavior |
| `partitioned` | Boolean | CHIPS partitioned cookie |

## Setting Headers

```typescript
export function proxy(request: NextRequest) {
  // Clone request headers
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-csrf-token', 'value');

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Set response headers
  response.headers.set('x-custom-header', 'value');

  return response;
}
```

## Reading Headers

```typescript
export function proxy(request: NextRequest) {
  // Get specific header
  const csrfHeader = request.headers.get('x-csrf-token');

  // Get all headers
  const allHeaders = request.headers;
}
```

## Matcher Configuration

### Target Specific Paths

```typescript
export const config = {
  matcher: '/api/:path*',  // Match all /api routes
};
```

### Multiple Paths

```typescript
export const config = {
  matcher: ['/api/:path*', '/dashboard/:path*'],
};
```

### Exclude Paths

```typescript
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
```

### Advanced Matcher with Conditions

```typescript
export const config = {
  matcher: [
    {
      source: '/api/:path*',
      locale: false,
      has: [
        { type: 'header', key: 'Authorization', value: 'Bearer Token' },
      ],
      missing: [
        { type: 'cookie', key: 'session', value: 'active' },
      ],
    },
  ],
};
```

## Returning Responses from Middleware

```typescript
export function proxy(request: NextRequest) {
  // Return JSON error
  return Response.json(
    { success: false, message: 'CSRF validation failed' },
    { status: 403 }
  );

  // Or redirect
  return NextResponse.redirect(new URL('/login', request.url));

  // Or rewrite
  return NextResponse.rewrite(new URL('/error', request.url));
}
```

## Execution Order

1. `headers` from `next.config.js`
2. `redirects` from `next.config.js`
3. Proxy/Middleware (`rewrites`, `redirects`, etc.)
4. `beforeFiles` rewrites from `next.config.js`
5. Filesystem routes
6. `afterFiles` rewrites from `next.config.js`
7. Dynamic Routes
8. `fallback` rewrites from `next.config.js`

## Important Notes

- **Server Functions are not separate routes** - They're POST requests to the route where they're used
- **Middleware runs on every request** - Use matchers to target specific paths
- **`cookies` is async in Server Components** - Use `await cookies()` or React's `use()` function
- **Can't set cookies during streaming** - Use Server Functions or Route Handlers for cookie operations
- **Middleware can't access server-only modules** - It runs in a separate context

## Version History

| Version | Changes |
|---------|---------|
| v16.0.0 | Middleware renamed to Proxy, defaults to Node.js runtime |
| v15.5.0 | Middleware can use Node.js runtime (stable) |
| v13.1.0 | Advanced flags added |
| v13.0.0 | Can modify request/response headers |
| v12.2.0 | Middleware stable |

## References

- [Next.js Proxy Documentation](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Next.js cookies() Function](https://nextjs.org/docs/app/api-reference/functions/cookies)
- [NextResponse API](https://nextjs.org/docs/app/api-reference/functions/next-response)
