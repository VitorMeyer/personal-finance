---
source: Docker Compose Specification
library: docker
package: docker-compose
topic: healthcheck depends_on PostgreSQL
fetched: 2026-06-19
official_docs: https://docs.docker.com/reference/compose-file/services/#healthcheck
---

# Docker Compose: Healthcheck + depends_on with PostgreSQL

## Healthcheck Attribute

```yaml
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost"]
  interval: 1m30s
  timeout: 10s
  retries: 3
  start_period: 40s
  start_interval: 5s
```

- `test`: Command to check health. List form: first item must be `NONE`, `CMD`, or `CMD-SHELL`
- `interval`: Time between checks (default: 30s)
- `timeout`: Max time for check to complete (default: 30s)
- `retries`: Consecutive failures before unhealthy (default: 3)
- `start_period`: Grace period on container start (default: 0s)
- `start_interval`: Check interval during start_period (default: 5s)

## depends_on with Condition

Long syntax enables waiting for dependency health:

```yaml
services:
  web:
    build: .
    depends_on:
      db:
        condition: service_healthy
        restart: true
      redis:
        condition: service_started
```

- `service_started`: Just wait for container to start (default short syntax behavior)
- `service_healthy`: Wait for healthcheck to pass
- `service_completed_successfully`: Wait for container to exit 0
- `required`: Set `false` to only warn (not fail) if dependency unavailable

## PostgreSQL Healthcheck Pattern

```yaml
services:
  db:
    image: postgres:18
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s

  app:
    build: .
    depends_on:
      db:
        condition: service_healthy
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/app

volumes:
  pgdata:
```

## Next.js + PostgreSQL Full Compose Example

```yaml
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD:-secret}
      POSTGRES_DB: appdb
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d appdb"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s
    ports:
      - "5432:5432"

  app:
    build:
      context: .
      dockerfile: Dockerfile
    depends_on:
      db:
        condition: service_healthy
    environment:
      DATABASE_URL: postgresql://app:${DB_PASSWORD:-secret}@db:5432/appdb
      NODE_ENV: production
      PORT: 3000
    ports:
      - "3000:3000"
    restart: unless-stopped

volumes:
  pgdata:
```

## Key Points

- Short `depends_on` syntax does NOT wait for health — use long syntax with `condition: service_healthy`
- `pg_isready` is the standard PostgreSQL healthcheck (ships with postgres image)
- `start_period` gives PostgreSQL time to initialize before counting failures
- Use `restart: true` on depends_on to restart app when DB restarts
- Environment variables with `${VAR:-default}` enable override via `.env` file
