---
source: OWASP + Next.js Documentation
library: csrf-protection
package: nextjs-csrf
topic: nextjs-double-submit-implementation
fetched: 2026-06-17T00:00:00Z
official_docs: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
---

# CSRF Double-Submit Cookie for Next.js

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT (Browser)                        │
│                                                             │
│  1. Read csrf_token cookie (httpOnly: false)                │
│  2. Include in X-CSRF-Token header for mutations            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    NEXT.JS PROXY/MIDDLEWARE                   │
│                                                             │
│  1. Check if mutation request (POST/PUT/PATCH/DELETE)       │
│  2. Skip validation for exempt routes (login/register)      │
│  3. Validate X-CSRF-Token header matches expected HMAC      │
│  4. Return 403 if invalid                                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    ROUTE HANDLERS                            │
│                                                             │
│  Process validated requests normally                         │
└─────────────────────────────────────────────────────────────┘
```

## Implementation

### 1. CSRF Token Utility (`lib/csrf.ts`)

```typescript
import crypto from 'crypto';

const CSRF_SECRET = process.env.CSRF_SECRET!; // 32+ bytes secret

export function generateCsrfToken(sessionId: string): string {
  const randomValue = crypto.randomBytes(32).toString('hex');
  const message = `${sessionId.length}!${sessionId}!${randomValue.length}!${randomValue}`;
  const hmac = crypto.createHmac('sha256', CSRF_SECRET)
    .update(message)
    .digest('hex');
  
  return `${hmac}.${randomValue}`;
}

export function validateCsrfToken(token: string, sessionId: string): boolean {
  try {
    const [hmacFromRequest, randomValue] = token.split('.');
    
    if (!hmacFromRequest || !randomValue) return false;
    
    const message = `${sessionId.length}!${sessionId}!${randomValue.length}!${randomValue}`;
    const expectedHmac = crypto.createHmac('sha256', CSRF_SECRET)
      .update(message)
      .digest('hex');
    
    // Constant-time comparison
    return crypto.timingSafeEqual(
      Buffer.from(hmacFromRequest, 'hex'),
      Buffer.from(expectedHmac, 'hex')
    );
  } catch {
    return false;
  }
}
```

### 2. Middleware/Proxy (`proxy.ts` or `middleware.ts`)

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { validateCsrfToken } from '@/lib/csrf';

// Exempt routes that don't need CSRF protection
const EXEMPT_ROUTES = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',  // See logout handling below
  '/api/webhooks',     // External webhooks
]);

// Safe methods that don't need CSRF validation
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Only validate mutations on API routes
  if (!pathname.startsWith('/api/') || SAFE_METHODS.has(method)) {
    return NextResponse.next();
  }

  // Skip exempt routes
  if (EXEMPT_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  // Get session ID (adjust based on your auth library)
  const sessionId = request.cookies.get('session_id')?.value;
  if (!sessionId) {
    return Response.json(
      { error: 'No session' },
      { status: 401 }
    );
  }

  // Get CSRF token from header
  const csrfToken = request.headers.get('x-csrf-token');
  if (!csrfToken) {
    return Response.json(
      { error: 'Missing CSRF token header' },
      { status: 403 }
    );
  }

  // Validate token
  if (!validateCsrfToken(csrfToken, sessionId)) {
    return Response.json(
      { error: 'Invalid CSRF token' },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
```

### 3. Set CSRF Token on Login (`app/api/auth/login/route.ts`)

```typescript
import { NextResponse } from 'next/server';
import { generateCsrfToken } from '@/lib/csrf';

export async function POST(request: Request) {
  // ... validate credentials ...
  
  const sessionId = await createSession(userId);
  const csrfToken = generateCsrfToken(sessionId);
  
  const response = NextResponse.json({ success: true });
  
  // Set httpOnly session cookie
  response.cookies.set('session_id', sessionId, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24 * 7  // 7 days
  });
  
  // Set readable CSRF cookie
  response.cookies.set('csrf_token', csrfToken, {
    httpOnly: false,  // MUST be readable by JavaScript
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
  
  return response;
}
```

### 4. Client-Side Token Inclusion

```typescript
// lib/api-client.ts
function getCsrfToken(): string | undefined {
  const match = document.cookie.match(/csrf_token=([^;]+)/);
  return match?.[1];
}

export async function apiFetch(url: string, options: RequestInit = {}) {
  const csrfToken = getCsrfToken();
  
  const headers = new Headers(options.headers);
  if (csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method || '')) {
    headers.set('x-csrf-token', csrfToken);
  }
  
  return fetch(url, { ...options, headers });
}
```

### 5. Logout Handling

```typescript
// app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  // Validate CSRF token before logout
  // (or use SameSite=Strict cookies which prevent cross-site logout)
  
  const response = NextResponse.json({ success: true });
  
  // Clear both cookies
  response.cookies.set('session_id', '', { maxAge: 0 });
  response.cookies.set('csrf_token', '', { maxAge: 0 });
  
  return response;
}
```

## Login/Register Exemption Strategy

### Option A: Skip CSRF for Auth Routes (Simple)

```typescript
// In proxy.ts
const EXEMPT_ROUTES = new Set(['/api/auth/login', '/api/auth/register']);
```

**Rationale**: Login/register don't have an authenticated session to protect. An attacker can't forge a login because they don't know the credentials.

### Option B: Use SameSite=Strict (Recommended)

```typescript
response.cookies.set('session_id', sessionId, {
  sameSite: 'strict',  // Prevents cross-site requests entirely
});
```

**Rationale**: With `SameSite=Strict`, the session cookie won't be sent on cross-site requests, making CSRF impossible for authenticated routes.

## Logout Handling

### Option A: Require CSRF Token (Standard)

```typescript
// Client must send CSRF token for logout
const response = await apiFetch('/api/auth/logout', { method: 'POST' });
```

### Option B: Use SameSite=Strict (Simpler)

If using `SameSite=Strict` on session cookie, logout is inherently protected because the session cookie won't be sent cross-site.

### Option C: GET Logout with Confirmation (Alternative)

```typescript
// GET /api/auth/logout - shows confirmation page
// POST /api/auth/logout - actually logs out (requires CSRF)
```

## Common Pitfalls & Solutions

### Pitfall 1: Reading CSRF Token from Cookie for Validation

```typescript
// WRONG - defeats the purpose
const csrfFromCookie = request.cookies.get('csrf_token')?.value;
const csrfFromHeader = request.headers.get('x-csrf-token');
if (csrfFromCookie !== csrfFromHeader) { ... }

// CORRECT - validate HMAC against session
const csrfToken = request.headers.get('x-csrf-token');
if (!validateCsrfToken(csrfToken, sessionId)) { ... }
```

### Pitfall 2: Not Binding Token to Session

```typescript
// WRONG - token reusable across sessions
const token = crypto.randomBytes(32).toString('hex');

// CORRECT - bind to session
const token = generateCsrfToken(sessionId);
```

### Pitfall 3: Forgetting httpOnly: false on CSRF Cookie

```typescript
// WRONG - client can't read cookie
response.cookies.set('csrf_token', token, { httpOnly: true });

// CORRECT - client must read cookie
response.cookies.set('csrf_token', token, { httpOnly: false });
```

### Pitfall 4: Not Regenerating Token on Login

```typescript
// WRONG - old token still valid
if (loginSuccess) {
  return NextResponse.json({ success: true });
}

// CORRECT - new token for new session
if (loginSuccess) {
  const newToken = generateCsrfToken(newSessionId);
  response.cookies.set('csrf_token', newToken, { ... });
}
```

### Pitfall 5: Missing Constant-Time Comparison

```typescript
// WRONG - timing attack vulnerable
if (hmacFromRequest === expectedHmac) { ... }

// CORRECT - constant-time comparison
if (crypto.timingSafeEqual(
  Buffer.from(hmacFromRequest, 'hex'),
  Buffer.from(expectedHmac, 'hex')
)) { ... }
```

## Security Checklist

- [ ] CSRF secret is 32+ bytes, stored securely
- [ ] Token bound to session ID via HMAC
- [ ] CSRF cookie has `httpOnly: false`
- [ ] CSRF cookie has `secure: true`, `sameSite: 'strict'`
- [ ] Session cookie has `httpOnly: true`
- [ ] Token validated on all mutation requests (POST/PUT/PATCH/DELETE)
- [ ] Login/register exempted or protected via SameSite
- [ ] Logout requires CSRF token or uses SameSite protection
- [ ] Token regenerated on login
- [ ] Constant-time comparison used
- [ ] Error responses don't leak token validity details

## References

- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Next.js Proxy Documentation](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Next.js cookies() API](https://nextjs.org/docs/app/api-reference/functions/cookies)
