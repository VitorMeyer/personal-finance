---
source: Official Next.js docs
library: nextjs
package: nextjs
topic: output standalone configuration
fetched: 2026-06-19
official_docs: https://nextjs.org/docs/app/api-reference/config/next-config-js/output
---

# Next.js `output: 'standalone'` Configuration

## How It Works

During `next build`, Next.js uses `@vercel/nft` to statically analyze `import`, `require`, and `fs` usage to determine all files each page needs.

With `output: 'standalone'`:
- Creates `.next/standalone/` with only necessary runtime files
- Includes a minimal `server.js` (replaces `next start`)
- Copies required `node_modules` selectively
- Does NOT auto-copy `public/` or `.next/static/` (must do manually)

## Configuration

```js
// next.config.js
module.exports = {
  output: 'standalone',
}
```

## Manual Copy After Build

```bash
cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/
```

## Environment Variables

```bash
PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
```

## Monorepo Support

```js
const path = require('path')

module.exports = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
}
```

## Including Extra Files (Native Dependencies)

```js
module.exports = {
  output: 'standalone',
  outputFileTracingIncludes: {
    '/*': ['node_modules/sharp/**/*', 'node_modules/aws-crt/dist/bin/**/*'],
  },
}
```

## Excluding Files

```js
module.exports = {
  output: 'standalone',
  outputFileTracingExcludes: {
    '/api/hello': ['./un-necessary-folder/**/*'],
  },
}
```

## Caveats

- Monorepo: tracing root defaults to project dir; use `outputFileTracingRoot` to expand
- Edge Runtime routes and fully static pages do not produce server trace files
- Prefer forward slashes in patterns for cross-platform compat
- Keep include patterns narrow to avoid oversized traces
