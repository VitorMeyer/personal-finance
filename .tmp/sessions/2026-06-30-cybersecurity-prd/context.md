# Task Context: PRD de Cibersegurança

Session ID: 2026-06-30-cybersecurity-prd
Created: 2026-06-30T00:00:00-03:00
Status: in_progress

## Current Request

Criar um PRD criterioso sobre cibersegurança da aplicação.

## Context Files (Standards to Follow)

- Nenhum arquivo em `.opencode/context/` encontrado.
- `AGENTS.md`: usar `graphify-out/GRAPH_REPORT.md` como mapa primário antes de ler código.
- `DESIGN.md`: referência visual/UX para estados e mensagens de segurança.

## Reference Files (Source Material to Look At)

- `graphify-out/GRAPH_REPORT.md`
- `docs/prd-security-input-and-file-validation.md`
- `docs/deploy.md`
- `next.config.ts`
- `lib/auth/session.ts`
- `lib/auth/csrf.ts`
- `lib/auth/token.ts`
- `lib/auth/password.ts`
- `lib/auth/middleware.ts`
- `lib/rate-limit.ts`
- `lib/audit.ts`
- `lib/env.ts`
- `lib/db/schema.ts`
- `docker-compose.prod.yml`
- `.env.production.example`
- `Dockerfile`

## External Docs Fetched

Nenhuma documentação externa necessária. PRD baseado em código e docs internos.

## Components

- Autenticação e sessão
- Autorização e ownership
- CSRF e proteção de mutações
- Validação de inputs e arquivos
- Banco de dados e isolamento de dados
- Auditoria e observabilidade
- Segurança de headers e navegador
- Deploy, segredos e backups
- Resposta a incidentes e métricas

## Constraints

- Aplicação financeira pessoal com dados sensíveis.
- Next.js com rotas server-side/API routes.
- PostgreSQL via Docker em produção.
- Auth própria com JWT, sessão persistida e cookies.
- CSP ainda em modo Report-Only.
- Rate limit atual é in-memory.

## Exit Criteria

- [ ] Criar `docs/prd-cybersecurity.md` com requisitos, critérios de aceite, riscos e fases.
- [ ] Cobrir ameaças prioritárias para dados financeiros, auth, imports, banco e deploy.
- [ ] Referenciar estado atual da aplicação e gaps conhecidos.
- [ ] Validar leitura do arquivo gerado.
