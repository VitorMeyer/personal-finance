---
source: Context7 API
library: Traefik
package: traefik
topic: Docker provider labels for production with Cloudflare DNS
fetched: 2026-07-01T00:00:00Z
official_docs: https://doc.traefik.io/traefik/reference/routing-configuration/other-providers/docker
---

# Traefik Docker Provider Labels — Production Reference

## Key Labels

### traefik.enable
```yaml
- "traefik.enable=true"
```
Explicitly enables Traefik for this container. Required when `providers.docker.exposedbydefault=false`.

### traefik.docker.network
```yaml
- "traefik.docker.network=proxy"
```
Specifies which Docker network Traefik uses to communicate with the container. **Critical for external networks** — must match the network name in your compose file or the external network name.

### Router: Host Rule
```yaml
- "traefik.http.routers.myapp.rule=Host(`app.example.com`"
```
Defines the domain routing rule. Supports `Host()`, `PathPrefix()`, `Headers()`, and combinators (`&&`, `||`).

### Router: Entrypoints
```yaml
- "traefik.http.routers.myapp.entrypoints=websecure"
```
Binds router to named entrypoint(s). Use `websecure` (port 443) for production TLS. Can be comma-separated for multiple: `web,websecure`.

### Router: TLS CertResolver
```yaml
- "traefik.http.routers.myapp.tls.certresolver=cloudflare"
```
Specifies the ACME certificate resolver name. Must match the resolver name defined in Traefik static config (e.g., `--certificatesresolvers.cloudflare.acme...`).

### Service: Load Balancer Port
```yaml
- "traefik.http.services.myapp.loadbalancer.server.port=3000"
```
**Required for Swarm; recommended for Compose.** Tells Traefik which port inside the container to forward traffic to. Without this, Traefik picks a random exposed port.

---

## Complete App Service Labels (Production + Cloudflare DNS)

```yaml
services:
  myapp:
    image: myapp:latest
    restart: unless-stopped
    networks:
      - proxy
    labels:
      - "traefik.enable=true"
      - "traefik.docker.network=proxy"
      - "traefik.http.routers.myapp.rule=Host(`app.example.com`)"
      - "traefik.http.routers.myapp.entrypoints=websecure"
      - "traefik.http.routers.myapp.tls.certresolver=cloudflare"
      - "traefik.http.services.myapp.loadbalancer.server.port=3000"
```

---

## External Network Pattern

When app and Traefik are in separate compose files/projects:

```yaml
# In app's docker-compose.yml
networks:
  proxy:
    external: true
    name: traefik_proxy  # Must match actual network name
```

**Gotcha**: `traefik.docker.network` must use the **actual network name**, not the compose alias. If compose file says `name: traefik_proxy`, label must be `traefik.docker.network=traefik_proxy`.

---

## Traefik Static Config for Cloudflare DNS Challenge

```yaml
# In traefik's docker-compose.yml command or traefik.yml
command:
  - "--providers.docker=true"
  - "--providers.docker.exposedbydefault=false"
  - "--providers.docker.network=proxy"
  - "--entrypoints.web.address=:80"
  - "--entrypoints.websecure.address=:443"
  - "--certificatesresolvers.cloudflare.acme.dnschallenge.provider=cloudflare"
  - "--certificatesresolvers.cloudflare.acme.email=you@example.com"
  - "--certificatesresolvers.cloudflare.acme.storage=/letsencrypt/acme.json"
  - "--certificatesresolvers.cloudflare.acme.dnschallenge.resolvers=1.1.1.1:53,8.8.8.8:53"
environment:
  - "CF_DNS_API_TOKEN=your-api-token"  # or CF_API_EMAIL + CF_API_KEY
```

**Note**: DNS challenge requires Cloudflare API token with `Zone:DNS:Edit` permission. Use `CF_DNS_API_TOKEN` (preferred) or legacy `CF_API_EMAIL` + `CF_API_KEY`.

---

## Multi-Router / Multi-Port Pattern

When container exposes multiple ports (e.g., API + admin):

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.docker.network=proxy"
  # API router
  - "traefik.http.routers.api.rule=Host(`api.example.com`)"
  - "traefik.http.routers.api.entrypoints=websecure"
  - "traefik.http.routers.api.tls.certresolver=cloudflare"
  - "traefik.http.routers.api.service=api-svc"
  - "traefik.http.services.api-svc.loadbalancer.server.port=3000"
  # Admin router
  - "traefik.http.routers.admin.rule=Host(`admin.example.com`)"
  - "traefik.http.routers.admin.entrypoints=websecure"
  - "traefik.http.routers.admin.tls.certresolver=cloudflare"
  - "traefik.http.routers.admin.service=admin-svc"
  - "traefik.http.services.admin-svc.loadbalancer.server.port=4000"
```

---

## Label Naming Convention

```
traefik.http.routers.<ROUTER_NAME>.<PROPERTY>
traefik.http.services.<SERVICE_NAME>.loadbalancer.server.port
```

- `<ROUTER_NAME>` and `<SERVICE_NAME>` are arbitrary identifiers
- Router and service names must match when linking: `traefik.http.routers.X.service=Y`
- If only one service/port, Traefik auto-links router to service with matching name prefix

---

## Common Pitfalls

1. **Missing `traefik.docker.network`** with external networks → Traefik can't reach container
2. **Network name mismatch** → compose alias vs actual `name:` field
3. **Missing `loadbalancer.server.port`** → Traefik picks random port or fails
4. **`exposedbydefault=false`** requires explicit `traefik.enable=true` on every service
5. **Cloudflare DNS challenge** needs `CF_DNS_API_TOKEN` env var mounted in Traefik container
6. **DNS propagation delay** → first cert issuance may take 30-60s; add `delayBeforeCheck: 0` if needed
