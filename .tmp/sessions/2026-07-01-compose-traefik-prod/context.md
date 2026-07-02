# Task Context: Compose Traefik Production

Session ID: 2026-07-01-compose-traefik-prod
Created: 2026-07-01T00:00:00Z
Status: in_progress

## Current Request
Adaptar compose de produção para subir PostgreSQL acessível somente internamente, buildar Next.js e publicar app via Traefik já existente com Cloudflare para domínio e SSL.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/project-intelligence/technical-domain.md
- .opencode/context/project-intelligence/decisions-log.md
- .opencode/context/project-intelligence/living-notes.md
- docs/deploy.md
- docs/secret-rotation.md
- .tmp/external-context/docker/compose-healthcheck.md
- .tmp/external-context/nextjs/docker-standalone.md
- .tmp/external-context/postgresql-docker-local-dev/docker-compose-setup.md
- .tmp/external-context/drizzle-orm/docker-postgres-setup.md
- .tmp/external-context/traefik/docker-provider-labels.md

## Reference Files (Source Material to Look At)
- docker-compose.prod.yml
- Dockerfile
- next.config.ts
- package.json
- .env.production.example

## External Docs Fetched
- Traefik Docker provider labels: enable explicit routing, set actual Docker network via `traefik.docker.network`, route by `Host()`, use `websecure`, use configured `certresolver`, and set container service port 3000.

## Components
- Docker Compose production topology
- PostgreSQL private network isolation
- Next.js standalone Docker build/runtime
- Traefik labels and external network
- Production env/documentation updates

## Constraints
- PostgreSQL must not publish host ports.
- PostgreSQL must be reachable only on private internal Docker network.
- App must join both private app network and external Traefik network.
- Cloudflare ACME configuration remains in existing Traefik stack.
- Keep existing migration service and healthcheck flow.

## Exit Criteria
- [ ] `docker-compose.prod.yml` removes public app port and exposes app via Traefik labels.
- [ ] `postgres` remains only on internal network with no host port.
- [ ] Env example documents domain and Traefik variables.
- [ ] Deploy docs explain external Traefik network and production command.
- [ ] Compose config validates or failure is reported before any fix.
