# PRD — Cibersegurança da aplicação

## 1. Objetivo

Definir requisitos de cibersegurança para proteger dados financeiros, contas de usuário, sessões, importações de arquivos, banco de dados, backups e operação em produção.

Este PRD transforma o estado atual de segurança da aplicação em um conjunto criterioso de controles, critérios de aceite e fases de evolução.

## 2. Problema

A aplicação processa dados financeiros pessoais e empresariais, incluindo contas, transações, cartões, metas, orçamentos, obrigações, importações CSV/PDF e credenciais de acesso. Comprometimento desses dados pode causar exposição de privacidade, alteração indevida de saldos, perda de rastreabilidade financeira e sequestro de sessão.

O código já possui bases importantes: autenticação própria, senha com Argon2id, sessão persistida, cookies seguros em produção, CSRF, rate limit, audit logs, validação de ambiente, headers de segurança e deploy Docker com usuário não-root. Ainda assim, há gaps de produto e operação que precisam virar requisitos explícitos: enforcement de ownership em todos os acessos, CSP fora de modo report-only, rate limit resiliente em produção, política de backups criptografados, resposta a incidentes e observabilidade de eventos críticos.

## 3. Escopo

- Autenticação, senha, sessão e logout.
- Autorização por usuário e isolamento de dados financeiros.
- Proteção contra CSRF, XSS, clickjacking, abuso de APIs e força bruta.
- Validação segura de inputs, payloads e arquivos importados.
- Auditoria de eventos sensíveis e trilha operacional.
- Segurança de banco, migrações, backups e segredos.
- Segurança de deploy Docker/produção.
- UX de segurança: mensagens, bloqueios, estados e recuperação.
- Critérios de teste e métricas de sucesso.

## 4. Fora de escopo

- Integração SSO/OAuth com provedores externos.
- MFA obrigatório no primeiro ciclo.
- Antivírus/antimalware externo para arquivos.
- WAF gerenciado ou SIEM externo.
- Criptografia end-to-end no navegador.
- Gestão corporativa de dispositivos.
- Compliance formal completo com auditor externo.

## 5. Ativos críticos

| Ativo | Sensibilidade | Risco principal |
|---|---:|---|
| Credenciais e hashes de senha | Alta | Account takeover |
| Cookies de sessão e CSRF | Alta | Sequestro de sessão / mutação indevida |
| Transações, contas e saldos | Alta | Exposição financeira / alteração indevida |
| Importações CSV/PDF | Alta | Vazamento de extratos / DoS por parsing |
| Audit logs | Média/Alta | Perda de rastreabilidade / dados sensíveis em logs |
| Backups PostgreSQL | Alta | Exfiltração em massa |
| Segredos de ambiente | Alta | Acesso amplo a auth e banco |
| Docker/host de produção | Alta | Execução remota / persistência indevida |

## 6. Estado atual observado

### Controles já existentes

- Senhas com Argon2id (`argon2id`, `memoryCost: 65536`, `timeCost: 3`).
- `AUTH_SECRET` obrigatório com pelo menos 32 caracteres.
- Sessões com JWT HS256, `jti`, expiração e persistência em banco.
- Cookies de sessão `httpOnly`, `sameSite: lax`, `secure` em produção.
- Token CSRF HMAC-SHA256 derivado do cookie de sessão, enviado via header em mutações.
- Guard `requireAuth()` e respostas padronizadas `401/403`.
- Rate limit in-memory por rota e cliente.
- Audit log para login, falha de login, logout, criação/destruição de sessão e eventos de segurança.
- Headers: `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS em produção.
- CSP configurada em `Content-Security-Policy-Report-Only`.
- Docker multi-stage com runtime como usuário `node`.
- PostgreSQL isolado em rede Docker e healthcheck em produção.
- PRD específico para limites de inputs e validação de arquivos.

### Gaps relevantes

- CSP ainda em modo report-only e permite `'unsafe-inline'`/`'unsafe-eval'`.
- Rate limit in-memory não escala entre réplicas e zera em restart.
- Política de backup criptografado existe como env opcional, mas não há requisito de obrigatoriedade em produção.
- Não há requisitos explícitos de revisão periódica de audit logs.
- Não há matriz formal de autorização por recurso/ação.
- Não há requisito formal de rotação de `AUTH_SECRET`, senhas de banco e chaves de backup.
- Não há processo documentado de resposta a incidentes.

## 7. Modelo de ameaças

| Ameaça | Vetor | Impacto | Prioridade |
|---|---|---:|---:|
| Força bruta de login | Tentativas repetidas por IP/conta | Account takeover | Alta |
| Sequestro de sessão | Roubo de cookie/token | Acesso total à conta | Alta |
| CSRF | Formulário/site externo acionando mutações | Alteração financeira | Alta |
| IDOR/tenant escape | Acesso a IDs de outro usuário | Vazamento/alteração de dados | Alta |
| XSS | Payload em campos textuais/importados | Roubo de sessão/dados | Alta |
| DoS por arquivo | PDF/CSV grande, corrompido ou complexo | Indisponibilidade | Média/Alta |
| Vazamento em logs | Senhas, PDF bruto, base64, stack trace | Exposição sensível | Alta |
| Backup exposto | Dump sem criptografia | Exfiltração total | Alta |
| Supply chain | Dependência vulnerável/imagem desatualizada | RCE ou vazamento | Média/Alta |
| Config fraca | Segredo curto, TLS ausente, env incorreto | Comprometimento sistêmico | Alta |

## 8. Requisitos funcionais

### RF01 — Autenticação segura

Login e registro devem aplicar validação server-side, hash forte de senha e respostas que não facilitem enumeração de usuários.

Critérios:

- Senhas devem manter hash Argon2id com parâmetros documentados.
- Senha deve ter mínimo de 8 e máximo de 128 caracteres.
- Erros de login não devem revelar se email existe.
- Falhas de login devem gerar audit log com metadados seguros.
- Rate limit deve proteger login, registro e endpoints sensíveis.

### RF02 — Gestão de sessão

Sessões devem ser revogáveis, expiráveis e vinculadas ao usuário correto.

Critérios:

- Cookie de sessão deve ser `httpOnly`, `secure` em produção, `sameSite=lax`, `path=/`.
- Token deve conter `sessionId`, `userId`, `jti`, emissão e expiração.
- Validação deve checar assinatura, expiração, sessão ativa no banco e `jti`.
- Logout deve invalidar sessão no banco e limpar cookies.
- Sessões expiradas ou de usuário inexistente devem ser removidas/invalidadas.
- Duração padrão deve ser curta o suficiente para app financeiro: alvo inicial 7 dias, máximo 30 dias.

### RF03 — Proteção CSRF em mutações

Toda mutação autenticada deve exigir token CSRF válido.

Critérios:

- Métodos `POST`, `PUT`, `PATCH` e `DELETE` devem ser protegidos.
- Token CSRF deve ser validado contra cookie de sessão por HMAC.
- Comparação deve ser timing-safe ou equivalente.
- Falha de CSRF deve retornar `403` sem stack trace.
- Falha de CSRF deve registrar `SECURITY_CSRF_REJECTED`.

### RF04 — Autorização e ownership

Todo acesso a recurso financeiro deve validar `userId` no backend.

Critérios:

- Nenhuma rota pode buscar, alterar ou excluir recurso só por `id` público.
- Queries devem filtrar por `userId` e, quando aplicável, `context` (`personal`/`business`).
- Relações entre recursos devem validar ownership de todos os lados: conta, categoria, transação, fatura, obrigação, tag, meta e lote de importação.
- Falha de ownership deve retornar `403` ou `404` seguro, sem revelar existência do recurso de outro usuário.
- Testes devem cobrir tentativa de acesso cruzado entre dois usuários.

### RF05 — Validação de entrada e payloads

Backend deve ser fonte da verdade para todos os dados recebidos.

Critérios:

- Schemas devem impor tipo, formato, obrigatoriedade e tamanho máximo.
- Payload inválido deve retornar `400` com erros por campo.
- Texto deve ser `trim` antes de validação de obrigatoriedade.
- Valores monetários devem usar centavos inteiros e rejeitar overflow/NaN.
- Datas devem aceitar somente formato esperado e ranges válidos.
- JSON textual persistido deve ter tamanho máximo e schema quando possível.

### RF06 — Segurança de importações CSV/PDF

Importações devem operar com defesa em profundidade.

Critérios:

- Validar extensão, tipo declarado, tamanho decodificado, número de páginas e texto extraído.
- Não persistir PDF original, base64, senha de PDF ou texto bruto extraído.
- Senha de PDF deve existir apenas em memória durante parsing.
- Arquivo inválido/corrompido deve retornar erro controlado 4xx.
- Diagnóstico detalhado só deve aparecer em desenvolvimento.
- Confirmar importação deve revalidar ownership da conta e elegibilidade de atualização de saldo.

### RF07 — Headers, CSP e proteção de navegador

Aplicação deve bloquear classes comuns de ataques no navegador.

Critérios:

- Manter `X-Content-Type-Options: nosniff`.
- Manter `X-Frame-Options: DENY` e `frame-ancestors 'none'`.
- Manter HSTS em produção com `max-age >= 31536000`.
- Migrar CSP de report-only para enforcement após janela de observação.
- Remover ou justificar `unsafe-eval` em produção.
- Reduzir `unsafe-inline` com nonce/hash quando viável.
- `connect-src`, `img-src`, `font-src` e `style-src` devem listar somente origens necessárias.

### RF08 — Rate limit e abuso

Endpoints sensíveis devem resistir a abuso automatizado.

Critérios:

- Login, registro, importação, parse de PDF/CSV e mutações financeiras devem ter rate limit.
- Resposta bloqueada deve retornar `429` com `Retry-After`.
- Evento bloqueado deve registrar `SECURITY_RATE_LIMITED`.
- Produção com múltiplas réplicas deve usar backend compartilhado de rate limit ou justificar limitação operacional.
- Chave de rate limit deve considerar IP/proxy confiável e, quando autenticado, usuário.

### RF09 — Auditoria

Eventos sensíveis devem ser rastreáveis sem expor dados sensíveis.

Critérios:

- Registrar login, falha de login, logout, sessão criada/destruída, criação/alteração/exclusão de recursos críticos, CSRF rejeitado e rate limit.
- Audit log deve conter `userId`, ação, recurso, timestamp, IP e user-agent quando disponíveis.
- Não registrar senha, token, cookie, base64, PDF bruto, texto extraído completo ou segredo.
- Criar visão/consulta administrativa futura para revisão de eventos suspeitos.
- Definir retenção mínima inicial de 180 dias ou justificar período menor.

### RF10 — Segredos e configuração

Configuração insegura deve falhar cedo.

Critérios:

- `AUTH_SECRET` deve ter pelo menos 32 caracteres aleatórios.
- `POSTGRES_PASSWORD` deve ser forte em produção.
- Variáveis obrigatórias devem falhar no startup com erro claro.
- Segredos não devem aparecer em logs, PRs, documentação real ou imagens Docker.
- Rotação de `AUTH_SECRET` deve ter plano, incluindo impacto em sessões ativas.
- Chaves de backup devem ser obrigatórias para backup de produção.

### RF11 — Banco de dados e persistência

Banco deve preservar isolamento, integridade e rastreabilidade.

Critérios:

- Tabelas financeiras devem ter `userId` quando representarem dados do usuário.
- Foreign keys devem usar `cascade`, `restrict` ou `set null` de forma intencional.
- Índices de `userId` devem existir nas consultas críticas.
- Migrações devem rodar antes da aplicação em produção.
- Erros de banco não devem expor SQL ou detalhes internos ao usuário final.
- Operações compostas devem usar transação quando precisarem de atomicidade financeira.

### RF12 — Backups e recuperação

Backups devem ser seguros e testáveis.

Critérios:

- Backup de produção deve ser criptografado por padrão.
- Chaves de backup devem ficar fora do repositório e fora da imagem Docker.
- Restore deve ser testado em ambiente não produtivo pelo menos mensalmente.
- Backups devem ter retenção definida e descarte seguro.
- Logs de backup não devem imprimir credenciais nem conteúdo do dump.

### RF13 — Segurança de deploy e runtime

Produção deve reduzir superfície de ataque.

Critérios:

- Container da aplicação deve rodar como usuário não-root.
- Expor somente porta necessária da aplicação.
- Banco deve ficar acessível apenas pela rede interna do compose.
- Imagem base deve ser atualizada em cadência definida.
- Build deve rodar `npm ci` a partir de lockfile.
- Healthcheck deve existir para app e banco.
- TLS deve ser obrigatório no reverse proxy/edge em produção.

### RF14 — UX de segurança

Estados de segurança devem ser claros sem vazar informação.

Critérios:

- Mensagens devem explicar ação esperada: tentar novamente, aguardar rate limit, reenviar formulário, fazer login.
- Erros não devem expor stack trace, IDs internos sensíveis ou existência de recurso alheio.
- Formulários devem ter labels visíveis e mensagens por campo.
- Ações destrutivas devem usar confirmação explícita.
- Estados críticos devem usar semântica visual consistente com `DESIGN.md`, sem depender só de cor.

## 9. Requisitos não funcionais

### Segurança

- Defesa em profundidade em UI, API, domínio, banco e deploy.
- Princípio do menor privilégio para sessão, banco, container e backups.
- Fail closed para auth, CSRF, env e autorização.

### Privacidade

- Coletar e persistir somente dados necessários.
- Evitar logs e diagnósticos com conteúdo financeiro bruto.
- Permitir exclusão consistente de dados do usuário via cascades planejados.

### Disponibilidade

- Inputs e arquivos devem ter limites para prevenir DoS.
- Healthchecks devem permitir restart/diagnóstico operacional.
- Restore deve ser validado antes de incidente real.

### Manutenibilidade

- Requisitos de segurança devem ter testes automatizados.
- Novas rotas devem seguir checklist de auth, CSRF, validação, ownership e audit log.
- Controles devem ser centralizados quando possível.

## 10. Critérios de aceite globais

- [ ] Todas as rotas autenticadas usam `requireAuth()` ou proteção equivalente.
- [ ] Todas as mutações autenticadas validam CSRF.
- [ ] Todas as consultas/alterações de recurso financeiro validam `userId`.
- [ ] Tentativa de acesso a recurso de outro usuário falha com `403`/`404` seguro.
- [ ] Login/registro/importação/mutações críticas têm rate limit.
- [ ] Eventos críticos geram audit log sem dados sensíveis.
- [ ] CSP tem plano de migração para enforcement e testes de regressão.
- [ ] Backups de produção são criptografados e restore é testado.
- [ ] Secrets obrigatórios falham no startup quando ausentes/fracos.
- [ ] Arquivos inválidos retornam erro 4xx controlado, nunca 500 esperado.
- [ ] Testes cobrem auth, CSRF, ownership, rate limit, validação de arquivo e logs seguros.
- [ ] Documentação de deploy inclui TLS, secrets, backup criptografado e restore.

## 11. Fases de implementação

### Fase 1 — Baseline obrigatório

- Criar checklist de segurança para novas rotas.
- Auditar rotas existentes para `requireAuth`, CSRF, validação e ownership.
- Garantir testes de acesso cruzado entre usuários.
- Tornar backup criptografado obrigatório em produção.
- Documentar rotação de secrets.

### Fase 2 — Hardening de navegador e abuso

- Monitorar CSP report-only.
- Remover `unsafe-eval` em produção ou documentar bloqueador técnico.
- Migrar CSP para enforcement.
- Evoluir rate limit para backend compartilhado se houver múltiplas réplicas.
- Padronizar `429` e audit log de abuso.

### Fase 3 — Observabilidade e resposta

- Criar consultas/visão para audit logs suspeitos.
- Definir runbook de incidente: contenção, rotação de secrets, revogação de sessões, restore e comunicação.
- Definir retenção de logs/backups.
- Testar restore mensalmente.

### Fase 4 — Controles avançados

- Avaliar MFA opcional.
- Alertas para login anômalo, muitas falhas, muitos 403/429 e importações suspeitas.
- Varredura automática de dependências/imagens em CI.
- Revisão periódica de permissões e threat model.

## 12. Métricas de sucesso

- 100% das rotas mutantes autenticadas com CSRF validado.
- 100% das rotas financeiras com teste de ownership ou revisão documentada.
- 0 logs contendo senha, cookie, token, PDF bruto, base64 ou segredo.
- 0 arquivo inválido causando 500 em fluxo esperado.
- 100% dos backups produtivos criptografados.
- Restore validado pelo menos 1 vez por mês.
- CSP enforcement ativado sem regressão crítica após janela de report-only.
- Tempo de contenção de incidente crítico documentado e testado em simulação.

## 13. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| CSP enforcement quebra recursos legítimos | Usar janela report-only, revisar violações, migrar por etapas |
| Rate limit in-memory falha em escala | Usar backend compartilhado antes de múltiplas réplicas |
| Ownership incompleto em rota antiga | Auditoria por rota + testes com dois usuários |
| Logs de debug vazam dados financeiros | Sanitização obrigatória + testes/grep em CI |
| Backup criptografado impede restore por perda de chave | Gestão de chave documentada e teste mensal de restore |
| Rotação de `AUTH_SECRET` derruba sessões | Janela planejada, comunicação e revogação controlada |
| Parâmetros Argon2 ficam caros demais em ambiente pequeno | Benchmark em deploy alvo e manter mínimo aceitável documentado |

## 14. Perguntas em aberto

1. A aplicação terá múltiplos usuários reais em produção ou uso individual/local?
2. Haverá reverse proxy com TLS gerenciado? Qual provedor?
3. Backups ficarão em disco local, storage externo ou ambos?
4. Qual retenção desejada para audit logs e backups?
5. MFA deve entrar como requisito de curto prazo ou roadmap futuro?
6. CSP pode bloquear `unsafe-eval` sem quebrar build/runtime atual?
7. Há necessidade de exportação/exclusão de dados por usuário como requisito de privacidade?

## 15. Referências internas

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
- `DESIGN.md`
