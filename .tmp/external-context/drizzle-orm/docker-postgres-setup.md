---
source: Official Drizzle Docs
library: drizzle-orm
package: postgres
topic: Docker PostgreSQL local setup
fetched: 2026-06-19
official_docs: https://orm.drizzle.team/docs/guides/postgresql-local-setup
---

# Local PostgreSQL with Docker

## Pull Image

```bash
docker pull postgres        # Latest
docker pull postgres:15     # Specific version
```

## Start Container

```bash
docker run --name drizzle-postgres \
  -e POSTGRES_PASSWORD=mypassword \
  -d -p 5432:5432 postgres
```

| Flag | Purpose |
|------|---------|
| `--name` | Container name |
| `-e POSTGRES_PASSWORD=` | Set password |
| `-e POSTGRES_USER=` | Set user (default: `postgres`) |
| `-e POSTGRES_DB=` | Set database name (default: same as user) |
| `-d` | Run in background |
| `-p 5432:5432` | Map container port to host |

## Verify

```bash
docker ps
# Should show container running with 0.0.0.0:5432->5432/tcp
```

## Connection URL Format

```
postgres://<user>:<password>@<host>:<port>/<database>
```

Default for Docker setup:
```
postgres://postgres:mypassword@localhost:5432/postgres
```

## Docker Compose (Optional)

```yaml
# docker-compose.yml
version: '3.8'
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: mypassword
      POSTGRES_DB: myapp
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

```bash
docker-compose up -d
```

URL: `postgres://postgres:mypassword@localhost:5432/myapp`
