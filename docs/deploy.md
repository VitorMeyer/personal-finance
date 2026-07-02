# Production deploy

## 1. Create env file

```bash
cp .env.production.example .env.production
```

Set strong values:
- `AUTH_SECRET`: at least 32 random characters
- `POSTGRES_PASSWORD`: strong database password
- `APP_PORT`: host port for the app, default `3000`

## 2. Build and start

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Deploy order:
1. `postgres` starts and becomes healthy.
2. `migrate` runs `npm run db:migrate` once.
3. `app` starts only after migrations succeed.

## 3. Check status

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml ps
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f app
```

## 4. Backups

```bash
POSTGRES_SERVICE=postgres npm run db:backup
```

Postgres data persists in Docker volume `postgres_prod_data`.
