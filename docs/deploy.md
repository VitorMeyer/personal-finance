# Production deploy

## 1. Create env file

```bash
cp .env.production.example .env.production
```

Set strong values:
- `AUTH_SECRET`: at least 32 random characters
- `POSTGRES_PASSWORD`: strong database password
- `APP_DOMAIN`: public hostname routed by Traefik, for example `finance.example.com`
- `TRAEFIK_NETWORK`: external Docker network already used by Traefik, default `traefik`
- `TRAEFIK_ENTRYPOINT`: HTTPS entrypoint in Traefik, default `websecure`
- `TRAEFIK_CERT_RESOLVER`: ACME resolver configured in Traefik, default `cloudflare`
- Backup encryption: configure `BACKUP_ENCRYPTION_KEY` or age recipient variables before production backups.

Create the external Traefik network once if it does not exist yet:

```bash
docker network create traefik
```

The production compose file does not publish host ports. Traefik must be attached to `TRAEFIK_NETWORK` and must provide the Cloudflare ACME resolver configured in `TRAEFIK_CERT_RESOLVER`.

## 2. Build and start

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Deploy order:
1. `postgres` starts and becomes healthy.
2. `migrate` runs `npm run db:migrate` once.
3. `app` starts only after migrations succeed.
4. Traefik routes `APP_DOMAIN` to the app container on port `3000`.

Network model:
- `postgres` and `migrate` use only the internal `personal_finance_prod` network.
- `postgres` has no published host ports.
- `app` joins the internal network for database access and the external Traefik network for HTTPS traffic.

## 3. Check status

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml ps
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f app
```

## 4. Backups

Production backups are encrypted by default and fail closed when `NODE_ENV=production` has no encryption configured.

Use one method:

- `BACKUP_ENCRYPTION_KEY`: symmetric GPG passphrase. Produces `.dump.gpg` files.
- `BACKUP_AGE_RECIPIENT` or `BACKUP_AGE_RECIPIENT_FILE`: age recipient. Produces `.dump.age` files.

Keep backup keys outside git, outside Docker images, and out of logs.

```bash
NODE_ENV=production POSTGRES_SERVICE=postgres npm run db:backup
```

Restore requires matching decryption material and explicit confirmation:

```bash
RESTORE_CONFIRM=true POSTGRES_SERVICE=postgres BACKUP_FILE=backups/postgres-YYYYMMDDTHHMMSSZ.dump.gpg npm run db:restore
```

For age backups, use `.dump.age` and set `BACKUP_AGE_IDENTITY_FILE` to a private identity file stored outside the repository.

Postgres data persists in Docker volume `postgres_prod_data`.

## 5. Secret rotation

Use `docs/secret-rotation.md` for rotation of:

- `AUTH_SECRET`
- `POSTGRES_PASSWORD`
- `BACKUP_ENCRYPTION_KEY`
- `BACKUP_AGE_RECIPIENT`, `BACKUP_AGE_RECIPIENT_FILE`, `BACKUP_AGE_IDENTITY_FILE`

Important: rotating `AUTH_SECRET` invalidates all active sessions and CSRF tokens immediately. Users must log in again.
