---
source: Docker Hub + Drizzle ORM + node-postgres
library: PostgreSQL + Docker
package: postgres + pg
topic: Operational gotchas and troubleshooting
fetched: 2026-06-19T00:00:00Z
official_docs: https://hub.docker.com/_/postgres
---

# Operational Gotchas & Troubleshooting

## Docker-Specific Issues

### 1. Data Not Persisting

**Symptom:** Data disappears after `docker compose down`

**Cause:** Wrong volume mount path

```yaml
# ❌ WRONG for PostgreSQL 17 and below
volumes:
  - postgres_data:/var/lib/postgresql

# ✅ CORRECT for PostgreSQL 17 and below
volumes:
  - postgres_data:/var/lib/postgresql/data

# ✅ CORRECT for PostgreSQL 18+
volumes:
  - postgres_data:/var/lib/postgresql
```

### 2. Init Scripts Not Running

**Symptom:** Scripts in `/docker-entrypoint-initdb.d/` don't execute

**Cause:** Database already initialized (data directory not empty)

**Fix:**
```bash
# Remove volume and restart
docker compose down -v
docker compose up -d
```

⚠️ This deletes all data. Only use in development.

### 3. Permission Denied on Init Scripts

**Symptom:** `permission denied` when running `.sh` scripts

**Fix:**
```bash
chmod +x ./init-scripts/*.sh
```

### 4. Container Exits Immediately

**Symptom:** Container starts and stops

**Check logs:**
```bash
docker compose logs db
```

**Common causes:**
- Missing `POSTGRES_PASSWORD`
- Port already in use (`5432`)
- Insufficient disk space

### 5. Connection Refused from Host

**Symptom:** `ECONNREFUSED 127.0.0.1:5432`

**Checklist:**
```bash
# 1. Is container running?
docker compose ps

# 2. Is port exposed?
docker compose port db 5432

# 3. Check container logs
docker compose logs db

# 4. Test from inside container
docker compose exec db psql -U postgres
```

### 6. Shared Memory Errors

**Symptom:** `could not resize shared memory segment`

**Fix:**
```yaml
services:
  db:
    shm_size: 128mb  # Add this
```

## Connection Issues

### 7. Authentication Failed

**Symptom:** `password authentication failed for user "postgres"`

**Causes:**
- Wrong password
- Using `POSTGRES_HOST_AUTH_METHOD=trust` (ignores password)
- Password changed after first initialization (won't take effect)

**Fix:** Remove volume and recreate with correct password:
```bash
docker compose down -v
# Fix docker-compose.yml
docker compose up -d
```

### 8. SSL Connection Errors

**Symptom:** `self-signed certificate` or `SSL required`

**Local dev fix:** Disable SSL
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app_db?sslmode=disable
```

**Production fix:** Enable SSL in Drizzle
```typescript
const db = drizzle({
  connection: {
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }  // Or true for strict
  }
});
```

### 9. Too Many Connections

**Symptom:** `sorry, too many clients already`

**Fix:** Reduce pool size
```typescript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,  // Default is 10
});
```

**Or increase PostgreSQL limit:**
```yaml
services:
  db:
    command: postgres -c max_connections=100
```

## Migration Issues

### 10. Migration Already Applied

**Symptom:** `relation "users" already exists`

**Cause:** Running `push` then `migrate` on same schema

**Fix:** Use one strategy consistently:
- Development: `drizzle-kit push` (no migration files)
- Production: `drizzle-kit generate` + `drizzle-kit migrate`

### 11. Migration Order Errors

**Symptom:** Foreign key violations during migration

**Cause:** Tables created in wrong order

**Fix:** Drizzle handles this automatically, but if manual:
```sql
-- Create parent table first
CREATE TABLE users (...);
-- Then child table
CREATE TABLE posts (... REFERENCES users(id));
```

### 12. Schema Drift

**Symptom:** `drizzle-kit push` wants to make unexpected changes

**Cause:** Manual changes in database not reflected in schema

**Fix:**
```bash
# Pull current schema from database
npx drizzle-kit pull

# Review changes, then push
npx drizzle-kit push
```

## Performance Issues

### 13. Slow Queries in Docker

**Symptom:** Queries much slower than expected

**Causes:**
- No indexes on frequently queried columns
- Large `shared_buffers` for small datasets
- Running on Docker Desktop (virtualization overhead)

**Fix:**
```typescript
// Add indexes in schema
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").unique(),  // Index automatically
  name: text("name"),
}, (table) => ({
  nameIdx: index("name_idx").on(table.name),  // Manual index
}));
```

### 14. Memory Issues

**Symptom:** Container killed by OOM

**Fix:** Limit PostgreSQL memory
```yaml
services:
  db:
    command: >
      postgres
      -c shared_buffers=128MB
      -c work_mem=4MB
      -c maintenance_work_mem=64MB
```

## TypeScript-Specific Issues

### 15. Type Mismatches

**Symptom:** TypeScript errors on query results

**Cause:** Schema types don't match actual data

**Fix:** Ensure schema reflects reality
```typescript
// ❌ Wrong - nullable column not marked
export const users = pgTable("users", {
  name: text("name"),  // Could be null
});

// ✅ Correct
export const users = pgTable("users", {
  name: text("name").notNull(),
  bio: text("bio"),  // Explicitly nullable
});
```

### 16. Missing Schema in Drizzle Instance

**Symptom:** No type inference on queries

**Fix:** Pass schema to drizzle
```typescript
import * as schema from "./schema";

const db = drizzle({ client: pool, schema });
// Now db.select().from(schema.users) is properly typed
```

## Quick Diagnostic Commands

```bash
# Check container status
docker compose ps

# View database logs
docker compose logs -f db

# Connect to database
docker compose exec db psql -U postgres -d app_db

# List databases
docker compose exec db psql -U postgres -c "\l"

# List tables
docker compose exec db psql -U postgres -d app_db -c "\dt"

# Check connections
docker compose exec db psql -U postgres -c "SELECT * FROM pg_stat_activity;"

# Restart database
docker compose restart db

# Nuclear option (delete all data)
docker compose down -v && docker compose up -d
```
