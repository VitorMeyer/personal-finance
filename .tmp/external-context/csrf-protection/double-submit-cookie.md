---
source: OWASP Cheat Sheet Series
library: csrf-protection
package: csrf-protection
topic: double-submit-cookie-pattern
fetched: 2026-06-17T00:00:00Z
official_docs: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
---

# CSRF Double-Submit Cookie Protection

## Overview

The Double-Submit Cookie pattern is a stateless CSRF protection technique where a random value is stored both as a cookie and as a request parameter/header. The server verifies they match.

## Signed Double-Submit Cookie (RECOMMENDED)

The most secure implementation explicitly ties tokens to the user's authenticated session using HMAC.

### Requirements

1. **Session-dependent value** - Changes with each login session (e.g., session ID, JWT random value)
2. **Secret cryptographic key** - Server-side HMAC secret
3. **Random value** - For anti-collision (cryptographically random)

### Token Generation (Pseudo-Code)

```javascript
// Gather values
const secret = getSecretSecurely("CSRF_SECRET");
const sessionID = session.sessionID;
const randomValue = crypto.randomBytes(32).toString('hex');

// Create HMAC message
const message = `${sessionID.length}!${sessionID}!${randomValue.length}!${randomValue}`;
const hmac = crypto.createHmac('sha256', secret).update(message).digest('hex');

// Final token: hmac.randomValue (avoid exposing sessionID)
const csrfToken = `${hmac}.${randomValue}`;

// Set cookie WITHOUT HttpOnly flag (client must read it)
response.cookie('csrf_token', csrfToken, {
  secure: true,
  sameSite: 'strict',
  httpOnly: false  // MUST be readable by JavaScript
});
```

### Token Validation (Pseudo-Code)

```javascript
// Get token from header or form field (NOT from cookie)
const csrfToken = request.headers['x-csrf-token'] || request.body.csrf_token;

// Split token
const [hmacFromRequest, randomValue] = csrfToken.split('.');

// Recreate expected HMAC
const secret = getSecretSecurely("CSRF_SECRET");
const sessionID = session.sessionID;
const message = `${sessionID.length}!${sessionID}!${randomValue.length}!${randomValue}`;
const expectedHmac = crypto.createHmac('sha256', secret).update(message).digest('hex');

// Constant-time comparison (prevents timing attacks)
if (!crypto.timingSafeEqual(Buffer.from(hmacFromRequest), Buffer.from(expectedHmac))) {
  return response.status(403).json({ error: 'Invalid CSRF token' });
}
```

## Naive Double-Submit Cookie (DISCOURAGED)

> **WARNING**: Vulnerable to cookie injection attacks via sibling subdomains, DNS takeover, or plaintext-HTTP cookie injection.

### How It Works

1. Generate cryptographically strong random value
2. Store in cookie (NOT httpOnly) AND send to client
3. Client sends value back in header/form field
4. Server compares cookie value with header/form value

### Why It's Weaker

- Attacker who can write cookies on target domain can bypass protection
- No session binding means tokens are reusable across sessions

## Key Principles

### Cookie Configuration

```
csrf_token=<random-value>; Secure; SameSite=Strict; Path=/
```

- **httpOnly: false** - Client JavaScript MUST read the cookie to include it in headers
- **Secure: true** - Only sent over HTTPS
- **SameSite: Strict** - Prevents cross-site sending

### Validation Rules

1. **Read token from header/field, NOT cookie** - Browsers auto-send cookies; explicit header proves intent
2. **Use constant-time comparison** - Prevents timing attacks
3. **Bind to session** - Token should be invalid after logout/new session
4. **Regenerate on login** - New session = new token

## Implementation Checklist

- [ ] Generate cryptographically random token
- [ ] Bind token to session ID via HMAC
- [ ] Set cookie with `httpOnly: false`, `secure: true`, `sameSite: 'strict'`
- [ ] Client reads cookie and sends in `X-CSrf-Token` header
- [ ] Server validates header matches expected HMAC
- [ ] Use `crypto.timingSafeEqual()` for comparison
- [ ] Regenerate token on login
- [ ] Invalidate token on logout

## Common Pitfalls

1. **Reading token from cookie for validation** - WRONG. Must read from header/form field
2. **Not binding to session** - Token reuse across sessions
3. **Using weak random values** - Must be cryptographically random
4. **Timing-safe comparison missing** - Use `crypto.timingSafeEqual()`
5. **Setting httpOnly: true** - Client can't read cookie to send header
6. **Not regenerating on login** - Old tokens remain valid
7. **Exposing session ID in token** - Use HMAC, not plaintext session ID

## References

- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP Double Defeat of Double-Submit Cookie](https://owasp.org/www-chapter-london/assets/slides/David_Johansson-Double_Defeat_of_Double-Submit_Cookie.pdf)
