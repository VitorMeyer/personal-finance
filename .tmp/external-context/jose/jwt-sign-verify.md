---
source: Context7 API
library: jose
package: jose
topic: JWT sign, verify, HS256, key generation, edge runtime
fetched: 2026-06-16T00:00:00Z
official_docs: https://github.com/panva/jose
context7_id: /panva/jose
---

# jose — JWT Signing & Verifying

## Overview

`jose` is a JavaScript library implementing JWA, JWS, JWE, JWT, JWK, JWKS standards. Works in Node.js, Edge Runtime (middleware), Cloudflare Workers, Deno, Bun — all Web-interoperable runtimes. **No native dependencies** — pure JavaScript/WebCrypto.

## 1. Symmetric JWT (HS256) — Recommended for This Project

### Signing a JWT

```javascript
import * as jose from 'jose'

const secret = new TextEncoder().encode(
  'cc7e0d44fd473002f1c42167459001140ec6389b7353f8088f4d9a95f2f596f2',
)
const alg = 'HS256'

const jwt = await new jose.SignJWT({ 'urn:example:claim': true })
  .setProtectedHeader({ alg })
  .setIssuedAt()
  .setIssuer('urn:example:issuer')
  .setAudience('urn:example:audience')
  .setExpirationTime('2h')
  .sign(secret)

console.log(jwt)
```

### Verifying a JWT

```javascript
const { payload, protectedHeader } = await jose.jwtVerify(jwt, secret, {
  issuer: 'urn:example:issuer',
  audience: 'urn:example:audience',
})

console.log(protectedHeader)
console.log(payload)
```

### Generating a Secret Key

```javascript
const secret = await jose.generateSecret('HS256')
console.log(secret) // CryptoKey instance
```

## 2. Asymmetric JWT (RS256 / ES256)

### Generate Key Pair

```javascript
const { publicKey, privateKey } = await jose.generateKeyPair('PS256')
```

### Sign with Private Key (RSA)

```javascript
const alg = 'RS256'
const privateKey = await jose.importJWK(jwk, alg)

const jwt = await new jose.SignJWT({ 'urn:example:claim': true })
  .setProtectedHeader({ alg })
  .setIssuedAt()
  .setIssuer('urn:example:issuer')
  .setAudience('urn:example:audience')
  .setExpirationTime('2h')
  .sign(privateKey)
```

### Verify with Public Key

```javascript
const publicKey = await jose.importJWK(jwk, alg)
const { payload, protectedHeader } = await jose.jwtVerify(jwt, publicKey, {
  issuer: 'urn:example:issuer',
  audience: 'urn:example:audience',
})
```

### Import PEM Keys

```javascript
// Import PKCS#8 private key
const ecPrivateKey = await jose.importPKCS8(pkcs8Pem, 'ES256')

// Import SPKI public key
const ecPublicKey = await jose.importSPKI(spkiPem, 'ES256')
```

## 3. Remote JWKS (for external auth providers)

```javascript
const JWKS = jose.createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

const { payload, protectedHeader } = await jose.jwtVerify(jwt, JWKS, {
  issuer: 'urn:example:issuer',
  audience: 'urn:example:audience',
})
```

## 4. Local JWKS (multiple keys)

```javascript
const JWKS = jose.createLocalJWKSet({
  keys: [
    { kty: 'RSA', e: 'AQAB', n: '...', alg: 'PS256' },
    { crv: 'P-256', kty: 'EC', x: '...', y: '...', alg: 'ES256' },
  ],
})

const { payload, protectedHeader } = await jose.jwtVerify(jwt, JWKS, {
  issuer: 'urn:example:issuer',
  audience: 'urn:example:audience',
})
```

## Key API Summary

| Function | Purpose |
|----------|---------|
| `new jose.SignJWT(payload)` | Create JWT builder |
| `.setProtectedHeader({ alg })` | Set algorithm |
| `.setIssuedAt()` | Set `iat` claim |
| `.setIssuer(iss)` | Set `iss` claim |
| `.setAudience(aud)` | Set `aud` claim |
| `.setExpirationTime(exp)` | Set `exp` claim (string like `'2h'` or Unix timestamp) |
| `.sign(key)` | Sign and return JWT string |
| `jose.jwtVerify(jwt, key, options)` | Verify JWT, return `{ payload, protectedHeader }` |
| `jose.generateSecret(alg)` | Generate symmetric key |
| `jose.generateKeyPair(alg)` | Generate asymmetric key pair |
| `jose.importJWK(jwk, alg)` | Import JWK as CryptoKey |
| `jose.importPKCS8(pem, alg)` | Import PKCS#8 PEM private key |
| `jose.importSPKI(pem, alg)` | Import SPKI PEM public key |

## Implementation Notes for This Project

- **HS256 (symmetric)** is ideal for single-server JWT cookie auth — simpler, faster
- Store the secret in environment variable, not in code
- `jose` uses WebCrypto API — works in Next.js Edge middleware and Node.js route handlers
- For JWT in httpOnly cookie: sign with short expiry (e.g., 15min–1h), store session ID for DB-backed revocation
- The `encrypt`/`decrypt` functions referenced in Next.js auth guide use `jose`'s `CompactEncrypt`/`compactDecrypt` for JWE
