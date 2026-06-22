<!-- Context: project-intelligence/decisions | Priority: critical | Version: 1.4 | Updated: 2026-06-18 -->

# Decisions Log

Registro das decisões que já viraram padrão do projeto. Ele liga contexto de negócio, implementação técnica e trade-offs já aceitos.

## Quick Reference

- **Purpose**: Guardar o racional por trás das decisões do app.
- **Format**: Uma decisão por bloco, com contexto, alternativa e impacto.
- **Status**: Decided | Pending | Under Review | Deprecated.

## Current Decisions

| Decision | Status | Impact |
|----------|--------|--------|
| Domínio financeiro unificado com contexto separável | Decided | permite ver empresa e pessoa física sem perder organização |
| Captura híbrida manual + importação | Decided | reduz atrito e mantém controle sobre dados importados |
| Recorrências, parcelas e assinaturas como vínculos de lançamento | Decided | melhora previsão de caixa e orçamento mensal |
| JWT em `httpOnly cookie` e rotas autenticadas por padrão | Decided | melhora segurança sem expor token ao cliente |
| Dashboard agregado por período | Decided | entrega leitura rápida de meses, semanas e categorias |
| Data-access com overloads backward-compatible para user scoping | Decided | migração incremental sem quebrar callers existentes |
| AppShell condicional para páginas de autenticação | Decided | layout consistente com sidebar em páginas protegidas |
| Prevenção de open redirect em fluxos de autenticação | Decided | segurança contra redirecionamento malicioso |
| Rate limiting in-memory com fixed-window para MVP | Decided | proteção contra brute-force em auth endpoints |
| Audit logging com user_id nullable para eventos anônimos | Decided | rastreabilidade completa incluindo tentativas não autenticadas |
| DB client dinâmico via Proxy para isolamento de testes | Decided | testes isolados sem mudar callers existentes |
| SQLCipher para criptografia full-database | Deprecated | superseded para o caminho de produção por PostgreSQL via Docker |
| PostgreSQL via Docker para banco multiuser | Decided | migração planejada para deploy multiuser com backup e operações maduras |
| Separação conceitual: consumo × obrigação × caixa | Decided | modelo mental claro para gráficos, obrigações e orçamento |
| CreditCardBill como obrigação agregada | Decided | fatura como unidade financeira, não compra isolada |
| Orçamento mensal usa mês de pagamento | Decided | reflete impacto real no caixa do mês |

## Decision: Domínio financeiro unificado com contexto separável

**Date**: 2026-06-11
**Status**: Decided
**Owner**: Produto + engenharia

### Context
O app precisa atender finanças da empresa e da pessoa física do mesmo titular sem misturar tudo de forma confusa.

### Decision
Manter um único domínio financeiro com separação por contexto, tipo de gasto e destino do gasto.

### Rationale
Isso evita duplicar fluxos e permite visão consolidada do dinheiro, que é o principal valor do produto.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Dois apps separados | simples conceitualmente | fragmenta a visão financeira | perderia o objetivo central do produto |
| Um domínio único sem contexto | implementação mais rápida | mistura dados e confunde o usuário | não atende a necessidade real |

### Impact
- **Positive**: visão unificada com separação clara.
- **Negative**: exige modelo de dados mais cuidadoso.
- **Risk**: regras mal definidas podem misturar contextos.

### Related
- `business-domain.md`
- `business-tech-bridge.md`

---

## Decision: Captura híbrida manual + importação

**Date**: 2026-06-11
**Status**: Decided
**Owner**: Produto + engenharia

### Context
O usuário precisa lançar dados manualmente, mas também importar planilhas, extratos e faturas.

### Decision
Usar fluxo híbrido: entrada manual com validação e importação com revisão antes de salvar.

### Rationale
Isso cobre o uso diário e evita depender apenas de parsing automático, que sempre falha em alguns casos.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Importação total automática | menos trabalho no caso ideal | erros silenciosos e baixa confiança | revisão humana é mais segura |
| Tudo manual | controle total | muito atrito para o usuário | escala pior para uso recorrente |

### Impact
- **Positive**: equilibra velocidade e confiança.
- **Negative**: adiciona etapa de conferência.
- **Risk**: se a revisão for ruim, o dado entra errado.

### Related
- `business-tech-bridge.md`
- `technical-domain.md`

---

## Decision: Recorrências, parcelas e assinaturas como vínculos de lançamento

**Date**: 2026-06-11
**Status**: Decided
**Owner**: Produto + engenharia

### Context
Alguns gastos não são eventos isolados. Eles se repetem, se parcelam ou afetam o orçamento de vários meses.

### Decision
Tratar essas situações como lançamentos relacionados, com vínculo entre origem e ocorrências futuras.

### Rationale
Sem isso, o mês parece mais saudável do que realmente é e o usuário perde previsibilidade.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Salvar tudo achatado | simples | ruim para projeção e rastreio | não sustenta orçamento futuro |
| Gerar tudo na hora sem vínculo | flexível | difícil de auditar | prejudica consistência |

### Impact
- **Positive**: melhora previsão, orçamento e leitura mensal.
- **Negative**: aumenta a complexidade do modelo.
- **Risk**: vínculo quebrado pode duplicar ou omitir lançamento.

### Related
- `business-domain.md`
- `business-tech-bridge.md`

---

## Decision: JWT em `httpOnly cookie` e rotas autenticadas por padrão

**Date**: 2026-06-11
**Status**: Deprecated
**Owner**: Engenharia

**Superseded By**: [PostgreSQL via Docker para banco multiuser](#decision-postgresql-via-docker-para-banco-multiuser)

### Context
O app vai lidar com dados financeiros sensíveis e precisa proteger sessão e acesso.

### Decision
Usar JWT em `httpOnly cookie`, com backend responsável por emitir, validar e renovar a sessão.

### Rationale
O token não fica acessível ao JavaScript do cliente, reduzindo risco de exposição e simplificando o fluxo de sessão.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| `localStorage` | fácil de implementar | expõe token ao JS | mais fraco para segurança |
| Bearer manual no frontend | explícito | mais atrito e manutenção | desnecessário para este caso |

### Impact
- **Positive**: sessão mais segura e rotas protegidas por padrão.
- **Negative**: exige disciplina no backend.
- **Risk**: falha em middleware ou expiração mal tratada pode quebrar login.

### Related
- `technical-domain.md`
- `business-tech-bridge.md`

---

## Decision: Dashboard agregado por período

**Date**: 2026-06-11
**Status**: Decided
**Owner**: Produto + engenharia

### Context
O usuário precisa bater o olho e entender meses, semanas, categorias e projeções futuras.

### Decision
Priorizar agregações por período e séries para gráficos, em vez de depender de leitura linha a linha.

### Rationale
O objetivo do dashboard é orientar decisão, não só listar lançamentos.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Lista detalhada primeiro | simples | leitura lenta | não entrega visão macro |
| Tudo em tempo real | atualiza sempre | pode piorar performance | agregação pronta é mais previsível |

### Impact
- **Positive**: leitura rápida e comparável.
- **Negative**: exige consultas/resumos bem definidos.
- **Risk**: métricas mal agregadas geram decisão errada.

### Related
- `business-domain.md`
- `technical-domain.md`

## Decision: Data-access com overloads backward-compatible para user scoping

**Date**: 2026-06-17
**Status**: Decided
**Owner**: Engenharia

### Context
O data-access layer (~1000 linhas, 30+ funções) precisava ser refatorado para aceitar userId em todas as operações, mas muitos callers ainda não passavam userId.

### Decision
Usar funções helper (resolveDataArgs, resolveIdArgs, resolveIdDataArgs) que detectam automaticamente se o primeiro argumento é userId ou data, com fallback para LEGACY_ADMIN_USER_ID.

### Rationale
Permite migração incremental: cada caller pode ser atualizado independentemente sem quebrar o build. O fallback é explícito e será removido quando todos os callers estiverem migrados.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Quebrar todas as assinaturas de uma vez | migração limpa | quebra o build até todos os callers serem atualizados | risco alto em codebase grande |
| Criar funções separadas (getAllAccounts vs getAllAccountsForUser) | explícito | duplicação de código, mais manutenção | não escala bem |
| Usar contexto global para userId | menos mudanças de assinatura | acoplamento implícito, difícil de testar | anti-pattern para server components |

### Impact
- **Positive**: migração incremental segura, cada subtask pode atualizar callers isoladamente.
- **Negative**: código temporário com overloads e fallback LEGACY_ADMIN_USER_ID.
- **Risk**: se o fallback não for removido, dados podem vazar entre usuários.

### Related
- `auth-patterns.md`
- `technical-domain.md`

---

## Decision: AppShell condicional para páginas de autenticação

**Date**: 2026-06-17
**Status**: Decided
**Owner**: Engenharia

### Context
Login e register pages precisam de layout diferente (centralizado, sem sidebar) mas devem manter consistência visual com o resto do app (theme toggle, tipografia).

### Decision
Criar componente AppShell que usa usePathname para detectar rotas públicas de auth e renderizar layout alternativo sem sidebar.

### Rationale
Centraliza a lógica de layout em um único componente, evitando duplicação de ThemeToggle e providers. A detecção por pathname é simples e previsível.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Layout groups separados ((auth) e (app)) | separação nativa do Next.js | duplica providers e ThemeToggle | manutenção duplicada |
| Middleware para reescrever layout | transparente | complexidade desnecessária | over-engineering |
| CSS para esconder sidebar | simples | sidebar ainda renderiza, acessibilidade ruim | não resolve o problema real |

### Impact
- **Positive**: layout consistente, código centralizado, fácil de estender.
- **Negative**: dependência de pathname string matching.
- **Risk**: se novas rotas públicas forem adicionadas, precisam ser incluídas no Set.

### Related
- `components/app-shell.tsx`
- `auth-patterns.md`

---

## Decision: Prevenção de open redirect em fluxos de autenticação

**Date**: 2026-06-17
**Status**: Decided
**Owner**: Engenharia

### Context
Fluxo de login/register usa query param `next` para redirecionar após autenticação. Sem validação, attacker poderia redirecionar para domínio externo malicioso.

### Decision
Criar getSafeNextPath() que valida se o path começa com "/" e não começa com "//", e redireciona para "/" como fallback seguro.

### Rationale
Previne ataques de open redirect mantendo a experiência de navegação pós-login. A validação é simples e cobre os vetores de ataque conhecidos.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Lista allowlist de paths | mais seguro | manutenção constante, não escala | over-engineering para MVP |
| Não usar redirect, sempre ir para "/" | simples | perde contexto de navegação | pior UX |
| Validar contra domínio completo | explícito | complexidade desnecessária para paths internos | não aplicável |

### Impact
- **Positive**: segurança contra open redirect, UX preservada.
- **Negative**: paths que começam com "//" são rejeitados (edge case legítimo raro).
- **Risk**: se a validação for muito restritiva, pode bloquear paths legítimos.

### Related
- `lib/auth/redirects.ts`
- `auth-patterns.md`

---

## Decision: Rate limiting in-memory com fixed-window para MVP

**Date**: 2026-06-18
**Status**: Decided
**Owner**: Engenharia

### Context
Endpoints de auth (login, register) precisam de proteção contra brute-force. O app roda em ambiente single-server e o middleware opera no Edge Runtime, onde acesso a Redis ou banco persistente não é viável.

### Decision
Implementar rate limiting in-memory com fixed-window usando Map<string, {count, resetAt}>. Chave composta por pathname + IP do cliente. Janela de 60 segundos com limit de 5 para login e 3 para register.

### Rationale
Map in-memory é zero-dependency, funciona no Edge Runtime e cobre o caso de ataque de baixo/médio volume. A janela fixa é simples de implementar e debugar. O cleanup de entradas expiradas acontece a cada request.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Redis-backed rate limiting | compartilhado entre instâncias, persistente | requer infra externa, não funciona no Edge Runtime | over-engineering para MVP single-server |
| Token bucket | mais suave para bursts | mais complexo de implementar | fixed-window é suficiente para auth endpoints |
| Rate limiting no banco | persistente | latência de escrita, não funciona no Edge | incompatível com middleware |

### Impact
- **Positive**: proteção imediata contra brute-force, zero dependência externa.
- **Negative**: state perde-se em restart, não compartilha entre instâncias.
- **Risk**: sob ataque distribuído de alto volume, Map pode crescer indefinidamente (mitigado pelo cleanup).

### Upgrade Path
Quando o app precisar de múltiplas instâncias ou rate limiting mais sofisticado, migrar para Redis-backed com ioredis. A interface `checkRateLimit(config)` já está abstraida o suficiente para trocar o backend.

### Related
- `lib/rate-limit.ts`
- `middleware.ts`
- `auth-patterns.md`

---

## Decision: Audit logging com user_id nullable para eventos anônimos

**Date**: 2026-06-18
**Status**: Decided
**Owner**: Engenharia

### Context
O sistema precisa registrar eventos de segurança (login, logout, CSRF rejected, rate limited) incluindo tentativas não autenticadas. Eventos como LOGIN_FAILED não têm userId válido.

### Decision
Criar tabela audit_logs com user_id nullable. Função logAuditEvent() aceita userId opcional. Escrita síncrona no SQLite. Ações tipadas via union type (AuditAction).

### Rationale
User_id nullable permite registrar eventos anônimos (LOGIN_FAILED, REGISTER, SECURITY_RATE_LIMITED) sem forçar um valor dummy. Escrita síncrona é aceitável para SQLite embedded e simplifica o código. Union type garante consistência nos tipos de ação.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| user_id obrigatório com "anonymous" como valor | schema mais simples | polui dados, difícil de filtrar | nullable é mais semântico |
| Escrita assíncrona/batch | menor impacto na latência | complexidade, risco de perda em crash | SQLite embedded é rápido o suficiente |
| Tabela separada para eventos anônimos | schema mais limpo | duplicação de schema e queries | nullable resolve sem duplicar |

### Impact
- **Positive**: rastreabilidade completa incluindo tentativas anônimas, schema simples.
- **Negative**: nullable exige cautela em queries (filtrar nulls quando necessário).
- **Risk**: se audit_logs crescer muito, queries por userId podem ficar lentas (mitigado por índice composto).

### Integration Points
- `lib/auth/users.ts` — REGISTER
- `lib/auth/session.ts` — SESSION_CREATED, SESSION_DESTROYED
- `app/api/auth/login/route.ts` — LOGIN, LOGIN_FAILED (com IP/user-agent)
- `app/api/auth/logout/route.ts` — LOGOUT (com IP/user-agent)
- `lib/db/data-access.ts` — CREATE, UPDATE, DELETE em todas as entidades
- NÃO integrado no middleware (Edge Runtime é incompatível com node:crypto/SQLite)

### Related
- `lib/audit.ts`
- `lib/db/schema.ts` (auditLogs table)
- `drizzle/0005_create_audit_logs.sql`
- `auth-patterns.md`

---

## Decision: DB client dinâmico via Proxy para isolamento de testes

**Date**: 2026-06-18
**Status**: Decided
**Owner**: Engenharia

### Context
O DB client original criava um singleton estático no momento do import. Quando testes definiam DB_PATH diferente via process.env, o client ainda apontava para o banco anterior, causando vazamento de estado entre suites de teste.

### Decision
Refatorar lib/db/client.ts para usar um Proxy que intercepta propriedades e reabre a conexão quando DB_PATH módia. O Proxy delegagetDbInstance() que compara o path atual com o resolvido e recria a conexão se necessário.

### Rationale
Proxy-based lazy singleton mantém a API de importação simples (`import { db } from "./db/client"`) enquanto suporta reabertura dinâmica. Não requer mudanças nos callers. O cleanup de WAL/SHM em test-utils.ts garante que artefatos SQLite não vazeiem entre suites.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Função getDb() explícita | mais explícito | exige mudar todos os callers | breaking change desnecessário |
| Jest module mock | funciona para Jest | não funciona com Node test runner nativo | não resolve o problema real |
| Reinicializar módulo manualmente | simples | frágil, depende de implementação do loader | anti-pattern |

### Impact
- **Positive**: testes isolados sem mudanças nos callers, API de importação preservada.
- **Negative**: Proxy adiciona indireção mínima (negligível em performance).
- **Risk**: se algum caller armazenar referência direta ao db antes do Proxy, não recebe atualização (não acontece com import estático).

### Related
- `lib/db/client.ts`
- `lib/auth/test-utils.ts`

---

## Decision: SQLCipher para criptografia full-database

**Date**: 2026-06-18
**Status**: Decided
**Owner**: Engenharia

### Context
O app armazena dados financeiros sensíveis em SQLite local via `better-sqlite3` + Drizzle. Após autenticação, isolamento por `user_id`, headers, CSRF, rate limiting e audit logging, a próxima camada de hardening é criptografar dados em repouso. A decisão desbloqueia a subtask 24 (implementação da criptografia) e muda a estratégia da subtask 25 (backup/restore seguro).

### Decision
Usar **SQLCipher/full-database encryption** como abordagem principal. A chave do banco deve vir de variável de ambiente, ser aplicada no `lib/db/client.ts` com `PRAGMA key` antes de qualquer operação SQLite/Drizzle, e a migração de banco plaintext para banco criptografado deve usar `sqlcipher_export()`.

### Rationale
SQLCipher preserva o modelo atual: Drizzle schema, queries, índices, filtros por período/contexto e `data-access.ts` continuam operando sobre SQLite normalmente. Para um app financeiro, criptografar o banco inteiro também protege metadados que field-level encryption deixaria expostos, como schema, índices e valores não selecionados para criptografia. O ponto de integração é centralizado no DB client dinâmico, reduzindo risco de mudanças espalhadas.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Field-level encryption com AES-256-GCM | não exige SQLite custom/native build; controle granular por coluna; bom para poucos campos ultra-sensíveis | exige mudanças em schema/data-access; campos criptografados com IV aleatório não são filtráveis/ordenáveis; criptografia determinística viabiliza igualdade mas vaza padrões; metadados e campos não criptografados seguem expostos | complexidade e risco de inconsistência maiores que o benefício para o MVP |
| Criptografar apenas backups | implementação simples e evita build nativo | banco em produção/dev segue legível em repouso | não atende ao objetivo de proteção do banco local |
| Adiar criptografia | zero custo imediato | mantém dados financeiros sensíveis em plaintext | fase atual é justamente hardening pós-auth |

### Implementation Plan
1. Preparar `better-sqlite3` para compilar com SQLCipher/custom SQLite amalgamation, documentando dependências nativas e fallback de setup.
2. Introduzir configuração obrigatória `DATABASE_ENCRYPTION_KEY`/equivalente para ambientes com criptografia habilitada; nunca commitar, logar ou gerar fallback inseguro.
3. Aplicar `PRAGMA key` imediatamente após abrir `new Database(dbPath)` e antes de `journal_mode`, `foreign_keys`, Drizzle ou qualquer query.
4. Validar a chave com uma leitura simples de `sqlite_master`; falhar rápido com erro genérico se a chave estiver ausente/incorreta em ambiente protegido.
5. Migrar bancos existentes plaintext usando `ATTACH DATABASE ... KEY ...` + `SELECT sqlcipher_export(...)`, mantendo backup plaintext temporário fora do repositório e removendo-o após validação.
6. Implementar rotação via `PRAGMA rekey` ou processo de exportação para novo arquivo com nova chave, sempre precedido de backup validado.
7. Para a subtask 25, gerar backups criptografados com **chave de backup separada**: preferir `sqlcipher_export()` para um arquivo de backup SQLCipher com `BACKUP_ENCRYPTION_KEY`, mais checksum/integrity check no restore. Se usar cópia/backup nativo do banco, documentar que ela preserva a chave do DB e não substitui a exigência de chave separada para backups exportáveis.

### Key Management
- Usar chaves/passphrases via env vars ou secret manager do ambiente; nunca valores hardcoded.
- Separar chave do banco (`DATABASE_ENCRYPTION_KEY`) da chave de backup (`BACKUP_ENCRYPTION_KEY`).
- Tratar perda de chave como perda de dados; documentar armazenamento seguro e procedimento de rotação.
- Evitar qualquer uso de chave no Edge Runtime; o acesso ao banco permanece em route handlers/server code Node.

### Performance
- SQLCipher adiciona custo de criptografia por página e derivação inicial da chave; para SQLite embedded/single-server e volume de MVP, o overhead esperado é aceitável.
- Field-level encryption teria custo baixo por campo, mas deslocaria complexidade para cada leitura/escrita e poderia exigir descriptografia em memória para operações que hoje são SQL/indexadas.

### Impact
- **Positive**: proteção ampla em repouso, schema/query/data-access preservados, menor risco de esquecer campos sensíveis.
- **Negative**: exige build nativo/custom SQLite amalgamation e cuidados de distribuição/deploy.
- **Risk**: falhas de build ou perda da chave bloqueiam acesso aos dados; mitigar com documentação, validação de startup, backup testado e processo de rotação.

### Related
- `.tmp/tasks/multiuser-security/subtask_23.json`
- `.tmp/tasks/multiuser-security/subtask_24.json`
- `.tmp/tasks/multiuser-security/subtask_25.json`
- `lib/db/client.ts`
- `lib/db/schema.ts`
- `.tmp/external-context/sqlcipher/sqlcipher-api.md`
- `.tmp/external-context/better-sqlite3/compilation.md`

---

## Decision: PostgreSQL via Docker para banco multiuser

**Date**: 2026-06-18
**Status**: Decided
**Owner**: Engenharia

### Context
Após implementar autenticação, isolamento por `user_id`, hardening de segurança e SQLCipher para o caminho SQLite local, o projeto decidiu preparar um caminho de deploy mais adequado a uso multiuser real. SQLite + SQLCipher é bom para app local/single-server, mas traz limitações para concorrência multiusuário, backup operacional, deploy em container e eliminação de build nativo customizado.

### Decision
Migrar o caminho de produção do banco de dados para **PostgreSQL via Docker Compose**, mantendo Drizzle ORM e a autenticação atual. A migração deve ser feita em fases: infraestrutura Docker, dependências/config Drizzle, schema PostgreSQL, client PostgreSQL, refactor async de auth/data-access, testes PostgreSQL e backup/restore com tooling nativo (`pg_dump`/`pg_restore`).

### Rationale
PostgreSQL oferece concorrência multiuser real, ecossistema maduro de backup/restore, integração natural com Docker e melhor alinhamento com deploy de produção. Manter Drizzle reduz a mudança conceitual no modelo de dados. Não adotar Supabase Auth/RLS neste momento evita reescrever autenticação e autorização ao mesmo tempo que a persistência.

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Continuar SQLite + SQLCipher | já implementado, simples para local | menor aderência a deploy multiuser/cloud, backup operacional mais manual | direção do produto agora prioriza PostgreSQL + Docker |
| Supabase completo (Auth + RLS + SDK) | plataforma gerenciada, RLS forte | reescreve auth, sessão e autorização junto com DB | mudança grande demais para esta fase |
| Supabase apenas como Postgres hospedado | similar ao Postgres direto com opção managed | adiciona decisões de pool/SSL/plano antes do Docker local estar estável | pode ser adotado depois, mantendo protocolo PostgreSQL |

### Impact
- **Positive**: deploy mais próximo de produção, backup/restore padrão, melhor concorrência e remove dependência de arquivo local como banco principal.
- **Negative**: grande refactor de chamadas síncronas para async e necessidade de Postgres em desenvolvimento/testes.
- **Risk**: migração de schema/callers pode quebrar fluxos amplos; mitigar com fases pequenas, testes de isolamento e Docker test DB.

### Migration Plan
1. Finalizar decisões de driver, Docker, teste e migração de dados.
2. Criar Dockerfile, `docker-compose.yml` e envs `DATABASE_URL`/`POSTGRES_*`.
3. Trocar dependências e `drizzle.config.ts` para PostgreSQL.
4. Migrar `lib/db/schema.ts` de `sqliteTable` para `pgTable` preservando tipos de domínio inicialmente.
5. Trocar `lib/db/client.ts` para client PostgreSQL.
6. Converter auth/session/audit e `data-access.ts` para async/await.
7. Atualizar seed/migrations/testes para PostgreSQL.
8. Implementar backup/restore com `pg_dump`/`pg_restore`.
9. Validar Docker, build, lint, tests e migrações.

### Related
- `.tmp/tasks/multiuser-security/task.json`
- `.tmp/tasks/multiuser-security/subtask_25.json`
- `lib/db/client.ts`
- `lib/db/schema.ts`
- `lib/db/data-access.ts`
- `drizzle.config.ts`
- `package.json`

---

## Decision: Separação conceitual: consumo × obrigação × caixa

**Date**: 2026-06-22
**Status**: Decided
**Owner**: Produto + engenharia

### Context
O app hoje registra transações como um caderninho/MVP, com `Transaction` acumulando intenção/compra, competência e liquidação. Isso funciona para registro simples, mas cria ambiguidade quando o usuário precisa responder perguntas diferentes: "quando comprei?", "o que preciso pagar?", "quando o dinheiro saiu?".

### Decision
Separar o modelo financeiro em três dimensões conceituais claras:
1. **Compras/Consumo** — quando o gasto/receita aconteceu (`transaction.date`)
2. **Contas a pagar/receber (Obrigações)** — compromissos com vencimento e status
3. **Fluxo de caixa** — quando dinheiro moveu (`paidAt`) ou data prevista para projeção

### Rationale
- Gráficos de consumo precisam refletir hábitos reais (data da compra)
- Orçamento mensal precisa refletir impacto real no caixa (mês de pagamento)
- Cartão de crédito não pode tratar cada compra como obrigação isolada; a fatura é a unidade de compromisso
- Separar conceitos permite que cada view do dashboard responda à pergunta certa sem ambiguidade

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Manter modelo único (caderninho) | simples | ambiguidade em gráficos, orçamento e cartão | não escala para uso real |
| Uma tabela por dimensão | separação máxima | complexidade excessiva, muitos joins | over-engineering para MVP |
| Derivar tudo em query | flexível | performance pior, lógica espalhada | difícil de manter |

### Impact
- **Positive**: cada view do dashboard responde à pergunta certa; orçamento reflete impacto real; cartão funciona corretamente
- **Negative**: exige modelagem nova (Obligation, CreditCardBill); queries precisam saber qual dimensão consultar
- **Risk**: se regras não forem claras, dados podem aparecer em mês errado

### Related
- `business-domain.md`
- `business-tech-bridge.md`
- `financial-domain-model.md`

---

## Decision: CreditCardBill como obrigação agregada

**Date**: 2026-06-22
**Status**: Decided
**Owner**: Produto + engenharia

### Context
Para cartão de crédito, cada compra individual não é uma obrigação separada no fluxo financeiro. A obrigação real é a fatura agregada, com data de abertura, vencimento e pagamento.

### Decision
Criar entidade `CreditCardBill` que representa a fatura como obrigação agregada, com:
- `openingDate`: quando a fatura abre
- `dueDate`: vencimento da fatura
- `paymentDate`: quando foi efetivamente paga
- `status`: pending, paid, canceled

### Rationale
- Compra em 23/06 com fatura que paga em 28/07 → consumo de junho, orçamento de julho
- Modelo mental correto: `Transaction` = o que comprei; `CreditCardBill` = quando preciso pagar
- Evita criar obrigação individual para cada compra de cartão

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Obrigação por compra de cartão | granular | não reflete realidade: fatura é agregada | confunde fluxo de caixa |
| Fatura sem entidade separada | simples | não permite rastrear status de pagamento | perde controle de compromisso |

### Impact
- **Positive**: modelo mental correto para cartão; orçamento reflete mês de pagamento real
- **Negative**: exige nova entidade e lógica de agregação
- **Risk**: se fatura não for gerada corretamente, compromissos ficam errados

### Related
- `business-domain.md`
- `financial-domain-model.md`

---

## Decision: Orçamento mensal usa mês de pagamento

**Date**: 2026-06-22
**Status**: Decided
**Owner**: Produto + engenharia

### Context
O orçamento mensal deve refletir quando o dinheiro efetivamente sai/entra na conta, não quando a compra foi feita. Isso é especialmente importante para cartão de crédito.

### Decision
- Orçamento mensal usa `paidAt` (realizado) ou `dueDate` (previsto) como referência
- Para cartão: compra em 23/06 → orçamento de julho (mês de pagamento da fatura)
- Para PIX/boleto pago imediato: impacta orçamento do mês da compra

### Rationale
- Usuário quer saber "quanto posso gastar este mês" baseado no que vai sair da conta
- Se compra de cartão em junho impactasse orçamento de junho, o mês pareceria mais caro do que realmente é
- Regra simples: orçamento = mês em que dinheiro move (ou vai mover)

### Alternatives Considered
| Alternative | Pros | Cons | Why Rejected? |
|-------------|------|------|---------------|
| Orçamento usa data da compra | simples | não reflete impacto real no caixa | usuário vê mês errado |
| Orçamento usa data de competência | contábil | confuso para usuário comum | over-engineering |

### Impact
- **Positive**: orçamento reflete realidade do caixa; evita surpresa no mês errado
- **Negative**: exige que queries de orçamento consultem `paidAt`/`dueDate` e não `transaction.date`
- **Risk**: se regras não forem aplicadas consistentemente, gráficos mostram mês errado

### Related
- `business-domain.md`
- `business-tech-bridge.md`
- `financial-domain-model.md`

---

## Onboarding Checklist

- [ ] Entender as decisões já fechadas.
- [ ] Saber quais trade-offs foram aceitos.
- [ ] Saber conectar decisão, negócio e implementação.
- [ ] Entender a separação conceitual: consumo × obrigação × caixa.
- [ ] Entender que CreditCardBill é obrigação agregada do cartão.
- [ ] Entender que orçamento mensal usa mês de pagamento.

## 📂 Codebase References

- `business-domain.md` - contexto e regras de negócio.
- `technical-domain.md` - como as decisões viram implementação.
- `business-tech-bridge.md` - ligação entre valor e solução.
- `app/layout.tsx` - base de interface e metadata.
- `app/page.tsx` - experiência inicial atual.

## Related Files

- `technical-domain.md` - Technical implementation affected by these decisions
- `business-tech-bridge.md` - How decisions connect business and technical
- `living-notes.md` - Current open questions that may become decisions
- `financial-domain-model.md` - Three-dimension financial model
