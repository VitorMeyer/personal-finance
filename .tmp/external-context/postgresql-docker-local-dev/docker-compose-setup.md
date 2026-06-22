---
source: Docker Hub Official Image + Drizzle ORM Docs
library: PostgreSQL
package: postgres
topic: Docker Compose local development setup
fetched: 2026-06-19T00:00:00Z
official_docs: https://hub.docker.com/_/postgres
---

# PostgreSQL Docker Compose Local Development

## Minimal Docker Compose Configuration

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    shm_size: 128mb
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

## Key Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `POSTGRES_PASSWORD` | **Yes** | - | Superuser password. Must not be empty. |
| `POSTGRES_USER` | No | `postgres` | Creates superuser with this name + database with same name. |
| `POSTGRES_DB` | No | Same as `POSTGRES_DB` | Name of default database created on first start. |
| `PGDATA` | No | `/var/lib/postgresql/17/docker` (v18+) | Data directory location. **Changed in v18** to version-specific path. |
| `POSTGRES_HOST_AUTH_METHOD` | No | `scram-sha-256` (v14+) | Auth method for host connections. Avoid `trust` in production. |

## Connection URL Format

```
postgresql://[user]:[password]@localhost:5432/[database]
```

**Concrete local example:**
```
postgresql://postgres:postgres@localhost:5432/app_db
```

## Volume Mounting (Critical Gotcha)

**PostgreSQL 18+:** Mount at `/var/lib/postgresql` (not `/var/lib/postgresql/data`)

**PostgreSQL 17 and below:** Mount at `/var/lib/postgresql/data`
```yaml
volumes:
  - postgres_data:/var/lib/postgresql/data  # PostgreSQL <=17
```

⚠️ **Warning:** Mounting at `/var/lib/postgresql` on v17 and below WILL NOT PERSIST data.

## Initialization Scripts

Place `*.sql`, `*.sql.gz`, or `*.sh` files in `/docker-entrypoint-initdb.d/`:

```yaml
services:
  db:
    image: postgres:17-alpine
    volumes:
      - ./init-scripts:/docker-entrypoint-initdb.d
      - postgres_data:/var/lib/postgresql/data
```

**Example `init-scripts/01-create-tables.sql`:**
```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL
);
```

⚠️ Scripts only run on **first startup** with empty data directory. If a script fails and container restarts, scripts won't re-run.

## Health Check Pattern

```yaml
healthcheck:
  test: ["CMD-SHELL", "pg_isready -U postgres"]
  interval: 5s
  timeout: 5s
  retries: 5
```

Use with `depends_on` in other services:
```yaml
services:
  app:
    depends_on:
      db:
        condition: service_healthy
```

## Multi-Database Setup (Dev + Test)

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:17-alpine
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app_dev
    volumes:
      - ./init-scripts/create-test-db.sh:/docker-entrypoint-initdb.d/create-test-db.sh
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

**`init-scripts/create-test-db.sh`:**
```bash
#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
    CREATE DATABASE app_test;
    GRANT ALL PRIVILEGES ON DATABASE app_test TO $POSTGRES_USER;
EOSQL
```

## Docker Secrets Alternative

For production-like local dev, use `_FILE` suffix:
```yaml
environment:
  POSTGRES_PASSWORD_FILE: /run/secrets/postgres-password
```
