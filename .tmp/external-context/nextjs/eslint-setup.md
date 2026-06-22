---
source: Next.js Official Docs
library: nextjs
package: eslint-config-next
topic: ESLint setup and configuration
fetched: 2026-06-19T00:00:00Z
official_docs: https://nextjs.org/docs/app/building-your-application/configuring/eslint
---

# Next.js ESLint Setup

## Dependencies Required

```bash
npm i -D eslint eslint-config-next
```

## Configuration (Flat Config - Next.js 16+)

Create `eslint.config.mjs`:

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

## Running ESLint

```bash
npx eslint .
```

## Key Notes

- Next.js 16 removed `next lint` command - use ESLint CLI directly
- `eslint-config-next/core-web-vitals` recommended for most projects
- `eslint-config-next/typescript` adds TypeScript-specific rules
- npm scripts automatically add `node_modules/.bin` to PATH, so `"lint": "eslint ."` works when deps are installed
