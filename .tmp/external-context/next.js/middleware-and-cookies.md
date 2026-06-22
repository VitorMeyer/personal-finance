---
source: Context7 API
library: Next.js
package: next
topic: middleware, proxy, matcher, cookies, protected routes, httpOnly
fetched: 2026-06-16T00:00:00Z
official_docs: https://nextjs.org/docs/app/building-your-application/routing/middleware
context7_id: /vercel/next.js
---

# Next.js App Router — Middleware, Cookies & Protected Routes

## 1. Proxy (Middleware) for Authentication

> **Note**: Next.js 16 renames `middleware` to `proxy`. The file is `proxy.ts` (or `proxy.js`) at the project root (same level as `app/`).

### Optimistic Auth Check Pattern

```tsx
// proxy.ts (project root)
import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from '@/app/lib/session'
import { cookies } from 'next/headers'

const protectedRoutes = ['/dashboard']
const publicRoutes = ['/login', '/signup', '/']

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
  const isProtectedRoute = protectedRoutes.includes(path)
  const isPublicRoute = publicRoutes.includes(path)

  // Decrypt session from cookie
  const cookie = (await cookies()).get('session')?.value
  const session = await decrypt(cookie)

  // Redirect to /login if not authenticated on protected route
  if (isProtectedRoute && !session?.userId) {
    return NextResponse.redirect(new URL('/login', req.nextUrl))
  }

  // Redirect to /dashboard if authenticated on public route
  if (isPublicRoute && session?.userId && !req.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl))
  }

  return NextResponse.next()
}

// Matcher — exclude static assets, API routes, images
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
}
```

### Simple Protected Route Redirect

```ts
import { NextResponse, NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const isAuthenticated = authenticate(request)
  if (isAuthenticated) {
    return NextResponse.next()
  }
  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = {
  matcher: '/dashboard/:path*',
}
```

### API Route Auth Guard (401 Response)

```ts
import { isAuthenticated } from '@lib/auth'

export const config = {
  matcher: '/api/:function*',
}

export function proxy(request: Request) {
  if (!isAuthenticated(request)) {
    return Response.json(
      { success: false, message: 'authentication failed' },
      { status: 401 }
    )
  }
}
```

## 2. Matcher Patterns

### Exclude Static Assets and API Routes

```ts
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
```

### Conditional Matcher with Header/Cookie Checks

```ts
export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*),',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
```

## 3. Cookies API (`next/headers`)

### Setting httpOnly/SameSite/Secure Cookies

```ts
import { cookies } from 'next/headers'

export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const session = await encrypt({ userId, expiresAt })
  const cookieStore = await cookies()

  cookieStore.set('session', session, {
    httpOnly: true,      // Not accessible via JavaScript
    secure: true,        // HTTPS only
    expires: expiresAt,  // Expiration date
    sameSite: 'lax',     // CSRF protection
    path: '/',           // Available across all routes
  })
}
```

### Reading, Setting, Deleting Cookies in Route Handlers

```ts
import { cookies } from 'next/headers'

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()

  const a = cookieStore.get('a')        // Read
  const b = cookieStore.set('b', '1')   // Set
  const c = cookieStore.delete('c')     // Delete
}
```

### Create Session with DB-Backed Session ID

```ts
import { cookies } from 'next/headers'
import { db } from '@/app/lib/db'
import { encrypt } from '@/app/lib/session'

export async function createSession(id: number) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  // 1. Create session in database
  const data = await db
    .insert(sessions)
    .values({ userId: id, expiresAt })
    .returning({ id: sessions.id })

  const sessionId = data[0].id

  // 2. Encrypt the session ID
  const session = await encrypt({ sessionId, expiresAt })

  // 3. Store in httpOnly cookie
  const cookieStore = await cookies()
  cookieStore.set('session', session, {
    httpOnly: true,
    secure: true,
    expires: expiresAt,
    sameSite: 'lax',
    path: '/',
  })
}
```

## Key Implementation Notes

- **Next.js 16 uses `proxy.ts`** instead of `middleware.ts` — the API is the same but the file name changed
- `cookies()` is async in Next.js 15+ — must `await` it
- `matcher` supports regex patterns and `has`/`missing` conditional matching
- Cookie options for auth: `httpOnly: true`, `secure: true`, `sameSite: 'lax'`, `path: '/'`
- The proxy function runs on the Edge runtime by default
