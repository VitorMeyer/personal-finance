# 0003 — Legacy Data to Initial Admin User

This migration is implemented as a TypeScript script because the initial admin password must be hashed with Argon2id before insertion.

Run:

```bash
LEGACY_ADMIN_PASSWORD="change-this-password" node --experimental-strip-types lib/db/migrate-legacy-admin.ts
```

Default values if env vars are omitted:

- `LEGACY_ADMIN_EMAIL=admin@local`
- `LEGACY_ADMIN_PASSWORD=CHANGE_ME_ON_FIRST_LOGIN`

The script:

1. Backs up `finance.db`.
2. Creates/ensures `users` and `sessions` exist.
3. Creates an initial local admin user if missing.
4. Assigns NULL `user_id` legacy rows to that admin.
5. Recreates owned tables with `user_id NOT NULL`.
6. Verifies no owned table has NULL `user_id`.

Change the admin password immediately after first login.
