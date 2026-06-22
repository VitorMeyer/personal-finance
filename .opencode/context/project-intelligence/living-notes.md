<!-- Context: project-intelligence/notes | Priority: critical | Version: 1.7 | Updated: 2026-06-20 -->

# Living Notes

Notas vivas do projeto: pendências, dúvidas abertas, riscos e padrões ainda em definição. Este arquivo deve mudar conforme o MVP evolui.

## Quick Reference

- **Purpose**: Registrar o estado atual do produto e o que ainda precisa de decisão.
- **Update**: Sempre que surgir dúvida, dívida técnica ou mudança de prioridade.
- **Audience**: Devs, produto e agentes que precisam do status real do projeto.

## Technical Debt

| Item | Impact | Priority | Mitigation |
|------|--------|----------|------------|
| LEGACY_ADMIN_USER_ID fallback ativo em data-access | dados podem vazar entre usuários se caller não passar userId | high | remover quando todos os callers confirmarem migração (subtask 27) |
| Middleware Next.js recomenda migração para proxy convention | warning não-crítico, funcionalidade preservada | low | avaliar migração quando Next.js estabilizar API |
| MODULE_TYPELESS_PACKAGE_JSON warnings em testes | poluição visual no output de testes | low | adicionar "type": "module" ao package.json ou configurar Jest |
| Turbopack NFT list tracing warning | warning não-crítico de build | low | ignorar, não afeta funcionalidade |
| Rate limiting state perde em restart | proteção ausente por alguns segundos após deploy | low | aceitável para MVP single-server; migrar para Redis quando multi-instância |
| Audit logs podem crescer indefinidamente | queries ficam lentas com volume alto | medium | adicionar rotina de cleanup/retention quando app estiver em produção |

## Open Questions

| Question | Stakeholders | Status | Next Action |
|----------|--------------|--------|-------------|
| Como classificar automaticamente importações parcialmente ambíguas? | produto + engenharia | open | definir regras de revisão e fallback manual |
| Qual é o modelo final de categorias, tags e destino do gasto? | produto | open | desenhar taxonomia mínima do MVP |
| Como representar reembolso sem duplicar a despesa original? | engenharia | open | definir vínculo entre lançamento original e entrada de reembolso |
| Como separar visão empresa/pessoa física sem dividir o app? | produto + engenharia | resolved | contexto global Empresa/Pessoal no header com provider compartilhado |
| Quais gráficos entram no dashboard inicial? | produto | open | priorizar os gráficos que respondem decisão diária |
| Como modelar `Obligation` no schema Drizzle? | engenharia | open | definir tabela com dueDate, status, paidAt, amount |
| Como gerar `CreditCardBill` automaticamente ao fechar fatura? | produto + engenharia | open | definir regra de abertura/fechamento e agregação de compras |
| Como migrar dados existentes para novo modelo? | engenharia | resolved | banco pode ser reiniciado; não há necessidade de migração |
| Queries de orçamento precisam consultar `paidAt`/`dueDate` em vez de `transaction.date` | engenharia | open | refatorar data-access para suportar nova lógica |

## Known Issues

| Issue | Severity | Workaround | Status |
|-------|----------|------------|--------|
| Contexto ainda é majoritariamente documental | high | usar `business-domain.md`, `technical-domain.md` e `business-tech-bridge.md` como fonte | known |
| A interface inicial ainda é apenas landing page | medium | usar o layout atual como base visual | resolved |

## Insights & Lessons Learned

### What Works Well
- Contexto dividido por domínio - facilita atualização por tipo de mudança.
- Bridge entre negócio e técnica - reduz decisão solta sem justificativa.
- Padrão de auth consistente em API routes e server components.
- Data-access com overloads backward-compatible permite migração incremental segura.
- Rate limiting in-memory no middleware - proteção imediata sem dependência externa.
- Audit logging com user_id nullable - rastreabilidade completa incluindo eventos anônimos.
- DB client dinâmico via Proxy - isolamento de testes sem mudar callers.
- Contexto Empresa/Pessoal global no header reduz troca repetida em cada tela sem dividir o app.

### What Could Be Better
- Falta um plano fechado do MVP - dificulta ordenar a entrega.
- Falta estruturar as primeiras entidades do domínio - atrasa implementação.
- Edge Runtime limita o que pode ser feito no middleware (sem SQLite, sem node:crypto).

### Lessons Learned
- Segurança precisa ser definida antes da primeira rota sensível.
- Importação sem revisão não é confiável para dado financeiro.
- Migração incremental de data-access é mais segura que quebrar tudo de uma vez.
- AppShell condicional evita duplicação de providers e layout.
- Estado financeiro global deve ser consumido via `useFinancialContext()` em telas client contextuais.
- Edge Runtime tem restrições severas: rate limiting usa Map in-memory, audit logging fica nos route handlers.
- SQLite WAL mode cria artefatos -wal e -shm que precisam ser limpos em testes.
- Proxy-based lazy singleton resolve o problema de singleton estático em testes sem breaking change.
- ESM imports precisam de extensão .ts explícita para Node test runner.

## Patterns & Conventions

### Code Patterns Worth Preserving
- `app/layout.tsx` - AppShell wrapper centraliza layout condicional.
- `lib/auth/middleware.ts` - requireAuth/unauthorizedResponse padrão para API routes.
- `lib/auth/server-user.ts` - requireServerUser padrão para server pages.
- `lib/db/data-access.ts` - resolveDataArgs/resolveIdArgs para overloads backward-compatible.
- `lib/auth/redirects.ts` - getSafeNextPath para prevenção de open redirect.
- `lib/rate-limit.ts` - checkRateLimit com interface abstraída para upgrade futuro.
- `lib/audit.ts` - logAuditEvent com user_id nullable e AuditAction union type.
- `lib/db/client.ts` - Proxy-based dynamic singleton para isolamento de testes.
- `lib/auth/test-utils.ts` - setupAuthTestEnv com cleanup de WAL/SHM.
- `components/app-shell.tsx` - Layout condicional baseado em pathname.
- `components/financial-context-provider.tsx` - Provider e switch global Empresa/Pessoal.
- `components/auth/LoginForm.tsx` - Padrão de form com Zod validation e error handling.
- `middleware.ts` - Edge middleware com CSRF + rate limiting + auth redirect.

### Gotchas for Maintainers
- Não assumir que importação automática resolve tudo - sempre precisa conferência.
- Não expor JWT no frontend - usar `httpOnly cookie`.
- Não misturar finanças pessoais e da empresa sem contexto explícito.
- Não recriar tabs locais Empresa/Pessoal; usar o switch global do header como fonte principal.
- Verificar se caller passa userId antes de usar funções de data-access.
- Paths que começam com "//" são rejeitados por getSafeNextPath (edge case legítimo raro).
- Edge Runtime não suporta node:crypto nem SQLite - não adicionar audit logging no middleware.
- Imports locais em data-access.ts precisam de extensão .ts para Node test runner.
- SQLite WAL mode cria -wal e -shm que devem ser limpos em testes.

## Active Projects

| Project | Goal | Owner | Timeline |
|---------|------|-------|----------|
| MVP financeiro | entregar captura, organização e visão macro | produto + engenharia | próximo ciclo |
| Multiuser security | proteger rotas, isolar dados, auth completo | engenharia | 22/27 subtasks concluídos, decision gate em subtask 23 |
| Modelo de domínio | fechar transações, categorias e vínculos | produto + engenharia | junto do MVP |

## Multiuser Security Status

### Completed (24/27)
- ✅ Subtask 11: Database indexes for user-scoped queries
- ✅ Subtask 13: Refactor data-access layer for user scoping
- ✅ Subtask 14: Refactor aggregation, dashboard, and import flows
- ✅ Subtask 15: Integrate auth into all API routes
- ✅ Subtask 16: Login and register pages
- ✅ Subtask 17: Logout, User Menu, and Session Redirect Handling
- ✅ Subtask 18: Security Headers via Next.js Config
- ✅ Subtask 19: CSRF Protection for Mutations
- ✅ Subtask 20: In-Memory Rate Limiting
- ✅ Subtask 21: Audit Logging System
- ✅ Subtask 22: Sensitive File Cleanup/.gitignore
- ✅ Subtask 23: Research and Decide on Database Encryption Approach
- ✅ Subtask 24: Implement Database Encryption

### Decision Gate Resolved
- **Subtask 23: Research and Decide on Database Encryption Approach** — resolved with SQLCipher/full-database encryption
  - Decision recorded in `decisions-log.md`
  - SQLCipher preserves Drizzle queries, indexes and current data-access layer
  - Main implementation risk: native/custom SQLite amalgamation build for `better-sqlite3`
  - Backups should use a separate backup key, preferably via SQLCipher export to a separately keyed backup DB

### Remaining
- Subtask 25: Finalize PostgreSQL Docker Migration Architecture
- Subtask 26: Create PostgreSQL Docker Infrastructure
- Subtask 27: Migrate Dependencies and Drizzle Config to PostgreSQL
- Subtask 28: Migrate Drizzle Schema from SQLite to PostgreSQL
- Subtask 29: Replace DB Client with PostgreSQL Connection
- Subtask 30: Convert Auth, Sessions, and Audit Persistence to Async PostgreSQL
- Subtask 31: Convert Data Access Layer and Callers to Async PostgreSQL
- Subtask 32: Update Seed, Migration Scripts, and Optional SQLite Data Migration
- Subtask 33: Update Test Infrastructure for PostgreSQL
- Subtask 34: Implement PostgreSQL Backup and Restore Procedures
- Subtask 35: Run Final Docker, Build, Lint, Test, and Security Validation

### Migration Pivot
- **PostgreSQL via Docker** is now the forward production path.
  - SQLCipher subtasks 23-24 remain completed historical/local SQLite work.
  - The old SQLite backup subtask 25 was replaced by PostgreSQL migration and backup tasks.
  - Biggest risk: synchronous SQLite data-access must become async PostgreSQL access across many callers.

## Archive (Resolved Items)

### Resolved: Estrutura de contexto principal
- **Resolved**: 2026-06-11
- **Resolution**: criado `business-domain.md`, `technical-domain.md`, `business-tech-bridge.md` e `decisions-log.md`
- **Learnings**: a separação por arquivo facilita manutenção e atualização contínua

### Resolved: Auth implementation e route protection
- **Resolved**: 2026-06-17
- **Resolution**: implementado JWT auth, data-access user-scoped, API routes protegidas, login/register pages
- **Learnings**: migração incremental com overloads backward-compatible é mais segura que breaking changes

### Resolved: Proteções de rota
- **Resolved**: 2026-06-17
- **Resolution**: todas as API routes usam requireAuth(), todas as server pages usam requireServerUser()
- **Learnings**: padrão consistente facilita manutenção e auditoria

### Resolved: Security hardening (subtasks 17-22)
- **Resolved**: 2026-06-18
- **Resolution**: implementado logout, security headers, CSRF protection, rate limiting, audit logging, .gitignore hardening
- **Learnings**: Edge Runtime tem restrições severas (sem SQLite/node:crypto); rate limiting in-memory e audit logging nos route handlers são a solução pragmática para MVP

## Onboarding Checklist

- [ ] Entender os riscos e pendências atuais.
- [ ] Saber quais decisões ainda estão abertas.
- [ ] Entender os padrões que devem ser preservados.
- [ ] Saber quais partes do MVP ainda não existem no código.
- [ ] Entender o padrão de auth (middleware.ts, server-user.ts, redirects.ts).
- [ ] Entender o padrão de data-access user-scoped com overloads.
- [ ] Entender as restrições do Edge Runtime (sem SQLite, sem node:crypto no middleware).
- [ ] Entender o padrão de rate limiting in-memory e seu upgrade path para Redis.
- [ ] Entender o padrão de audit logging com user_id nullable.
- [ ] Entender o DB client dinâmico via Proxy para isolamento de testes.
- [ ] Entender as três dimensões financeiras: consumo, obrigações e caixa.
- [ ] Entender que schema precisa evoluir para suportar Obligation e CreditCardBill.

## 📂 Codebase References

- `business-domain.md` - escopo e regras do produto.
- `technical-domain.md` - stack, padrões e segurança.
- `business-tech-bridge.md` - ligação entre feature e implementação.
- `decisions-log.md` - decisões já fechadas.
- `auth-patterns.md` - padrões de autenticação detalhados.
- `lib/auth/middleware.ts` - requireAuth, AuthError, unauthorizedResponse.
- `lib/auth/server-user.ts` - getServerUser, requireServerUser.
- `lib/db/data-access.ts` - data layer user-scoped.
- `components/app-shell.tsx` - layout condicional.
- `app/login/page.tsx` - login page pattern.
- `app/register/page.tsx` - register page pattern.

## Related Files

- `decisions-log.md` - Past decisions that inform current state
- `business-domain.md` - Business context for current priorities
- `technical-domain.md` - Technical context for current state
- `business-tech-bridge.md` - Context for current trade-offs
- `auth-patterns.md` - Auth implementation patterns
- `financial-domain-model.md` - Three-dimension financial model
