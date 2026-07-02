# Auditoria de segurança das rotas API

Escopo: todas as rotas `app/api/**/route.ts` existentes em 2026-06-30.

Referências: `docs/prd-cybersecurity.md` e `docs/security-route-checklist.md`.

Legenda:

- **PASS**: controle presente no handler ou camada chamada.
- **FLAG**: controle parcial, depende de premissa operacional ou precisa teste específico.
- **BLOCK**: gap de segurança a corrigir antes de considerar Fase 1 completa.
- **N/A**: não aplicável ao método.

## Resumo executivo

- 28 arquivos de rota API auditados.
- Autenticação está presente em todas as rotas financeiras via `requireAuth()` ou, em `/api/auth/me`, `getCurrentUser()`.
- CSRF é centralizado em `proxy.ts` para mutações autenticadas.
- Validação com Zod está presente na maioria dos payloads e filtros.
- Gaps principais estão em validação de ownership de IDs relacionados enviados no payload: `categoryId`, `tagIds`, `creditCardBillId`, `paymentTransactionId`, `linkedAccountId`, `transactionId` e linhas de importação confirmadas pelo cliente.
- Rate limit cobre somente login e registro; importações e mutações financeiras ainda não têm proteção específica.
- Audit log existe em serviços de mutação de dados, mas registro de usuário e alguns eventos de abuso/importação precisam cobertura explícita.

## Matriz por rota

| Rota | Métodos | Auth | CSRF mutação | Validação | Ownership | Rate limit | Audit | Status |
|---|---|---|---|---|---|---|---|---|
| `app/api/accounts/route.ts` | `GET`, `POST` | PASS | PASS | PASS | PASS para criação; `paymentAccountId` validado no serviço | FLAG ausente para mutação financeira | PASS via `createAccount` | FLAG |
| `app/api/accounts/[id]/route.ts` | `GET`, `PATCH`, `DELETE` | PASS | PASS | PASS | PASS para conta e `paymentAccountId` | FLAG ausente para mutação financeira | PASS via serviço | FLAG |
| `app/api/categories/route.ts` | `GET`, `POST` | PASS | PASS | PASS | FLAG `parentId` não validado contra `userId` | FLAG ausente | PASS via `createCategory` | BLOCK |
| `app/api/categories/[id]/route.ts` | `GET`, `PATCH`, `DELETE` | PASS | PASS | PASS | FLAG rota filtra categoria por `userId`, mas `parentId` em update não valida ownership | FLAG ausente | PASS via serviço | BLOCK |
| `app/api/tags/route.ts` | `GET`, `POST` | PASS | PASS | PASS | PASS | FLAG ausente | PASS via `createTag` | FLAG |
| `app/api/tags/[id]/route.ts` | `GET`, `PATCH`, `DELETE` | PASS | PASS | PASS | PASS para tag | FLAG ausente | PASS via serviço | FLAG |
| `app/api/transactions/route.ts` | `GET`, `POST` | PASS | PASS | PASS | BLOCK `POST` valida `accountId`, mas não valida `categoryId`, `tagIds` nem `creditCardBillId` contra `userId` | FLAG ausente | PASS via `createTransaction` | BLOCK |
| `app/api/transactions/[id]/route.ts` | `GET`, `PATCH`, `DELETE` | PASS | PASS | PASS | BLOCK rota filtra transação por `userId`, mas `PATCH` não valida novos `accountId`, `categoryId`, `tagIds`, `creditCardBillId` contra `userId` | FLAG ausente | PASS via serviço | BLOCK |
| `app/api/budgets/route.ts` | `GET`, `POST` | PASS | PASS | PASS | PASS para `categoryId` via `getCategoryById(user.id, ...)`; total budget por `userId` | FLAG ausente | PASS via serviço | FLAG |
| `app/api/budgets/copy-previous/route.ts` | `POST` | PASS | PASS | PASS | PASS usa `userId` e contexto nos serviços | FLAG ausente | PASS via serviços chamados | FLAG |
| `app/api/savings-goals/route.ts` | `GET`, `POST` | PASS | PASS | PASS | BLOCK `linkedAccountId` não validado contra `userId` na criação | FLAG ausente | PASS via `createSavingsGoal` | BLOCK |
| `app/api/savings-goals/[id]/route.ts` | `GET`, `PATCH`, `DELETE` | PASS | PASS | PASS | BLOCK rota filtra meta por `userId`, mas `PATCH` não valida `linkedAccountId` contra `userId` | FLAG ausente | PASS via serviço | BLOCK |
| `app/api/savings-goals/contributions/route.ts` | `POST` | PASS | PASS | PASS | PASS valida `goalId` via `getSavingsGoalById(user.id, ...)` | FLAG ausente | PASS via serviço | FLAG |
| `app/api/obligations/route.ts` | `GET`, `POST` | PASS | PASS | PASS | BLOCK `transactionId` e `creditCardBillId` não validados contra `userId` na criação | FLAG ausente | PASS via `createObligation` | BLOCK |
| `app/api/obligations/[id]/route.ts` | `GET`, `PATCH` | PASS | PASS | PASS | BLOCK rota filtra obrigação por `userId`, mas `PATCH` não valida novos `transactionId`/`creditCardBillId` contra `userId` | FLAG ausente | PASS via serviço | BLOCK |
| `app/api/obligations/[id]/pay/route.ts` | `POST` | PASS | PASS | PASS | PASS obrigação filtrada por `userId` | FLAG ausente | PASS via `updateObligation` | FLAG |
| `app/api/obligations/[id]/cancel/route.ts` | `POST` | PASS | PASS | N/A sem body | PASS obrigação filtrada por `userId` | FLAG ausente | PASS via `updateObligation` | FLAG |
| `app/api/credit-card-bills/route.ts` | `GET`, `POST` | PASS | PASS | PASS | BLOCK `accountId` e `paymentTransactionId` não validados contra `userId` na criação | FLAG ausente | PASS via `createCreditCardBill` | BLOCK |
| `app/api/credit-card-bills/[id]/route.ts` | `GET`, `PATCH` | PASS | PASS | PASS | BLOCK rota filtra fatura por `userId`, mas `PATCH` não valida novos `accountId`/`paymentTransactionId` contra `userId` | FLAG ausente | PASS via serviço | BLOCK |
| `app/api/credit-card-bills/[id]/close/route.ts` | `POST` | PASS | PASS | PASS | PASS fatura e transações filtradas por `userId` | FLAG ausente | PASS via `updateCreditCardBill` | FLAG |
| `app/api/credit-card-bills/[id]/pay/route.ts` | `POST` | PASS | PASS | PASS | BLOCK fatura filtrada por `userId`, mas `paymentTransactionId` do payload não é validado contra `userId` | FLAG ausente | PASS via `updateCreditCardBill` | BLOCK |
| `app/api/credit-card-bills/[id]/recalculate/route.ts` | `POST` | PASS | PASS | N/A sem body | PASS fatura e transações filtradas por `userId` | FLAG ausente | PASS via `updateCreditCardBill` | FLAG |
| `app/api/import/parse/route.ts` | `POST` | PASS | PASS | PASS | PASS seleção usa contas carregadas por `userId`; dados retornados ainda precisam revalidação no confirm | BLOCK importação sem rate limit específico | N/A parse não persiste dados financeiros | FLAG |
| `app/api/import/confirm/route.ts` | `POST` | PASS | PASS | PASS | BLOCK cliente pode enviar/alterar `rows` com `accountId`, `categoryId`, `tagIds` e `creditCardBillId`; `confirmImport` não revalida ownership de todos os IDs antes de persistir | BLOCK importação sem rate limit específico | PASS indireto via batch/transações; precisa teste de dados sensíveis | BLOCK |
| `app/api/auth/login/route.ts` | `POST` | N/A pública | N/A pública | PASS | N/A | PASS via `proxy.ts` | PASS `LOGIN`/`LOGIN_FAILED`; FLAG loga email em `console.warn` para usuário inexistente | FLAG |
| `app/api/auth/register/route.ts` | `POST` | N/A pública | N/A pública | PASS | N/A | PASS via `proxy.ts` | FLAG não registra evento `REGISTER`; resposta `409 Email já cadastrado` revela existência de email | FLAG |
| `app/api/auth/logout/route.ts` | `POST` | FLAG usa token direto para permitir logout idempotente | PASS quando autenticado; sem cookie válido passa como público efetivo após proxy 401 se protegido | N/A | N/A | FLAG não específico | PASS `LOGOUT` | FLAG |
| `app/api/auth/me/route.ts` | `GET` | PASS via `getCurrentUser()` | N/A | N/A | N/A | N/A | N/A | PASS |

## Findings bloqueantes

### BLOCK-01 — IDs relacionados em transações não validam ownership

Arquivos:

- `app/api/transactions/route.ts`
- `app/api/transactions/[id]/route.ts`
- `lib/db/data-access.ts`

Problema: `accountId` é validado no `POST`, mas `categoryId`, `tagIds` e `creditCardBillId` podem referenciar registros de outro usuário. `PATCH` também aceita novos IDs relacionados sem validação equivalente.

Correção esperada: antes de criar/atualizar transação, validar todos os IDs relacionados com consultas filtradas por `userId`; retornar `400`/`404` seguro quando algum vínculo não pertencer ao usuário.

### BLOCK-02 — Confirmação de importação confia em linhas enviadas pelo cliente

Arquivos:

- `app/api/import/confirm/route.ts`
- `lib/import/confirm-service.ts`

Problema: fluxo `parse` enriquece linhas com IDs do usuário, mas `confirm` recebe `rows` do cliente e persiste `accountId`, `categoryId`, `tagIds` e `creditCardBillId` sem revalidar ownership completo.

Correção esperada: `confirmImport` deve validar cada ID relacionado por `userId` antes de criar lote, transações, vínculos de tags, faturas ou atualização de saldo.

### BLOCK-03 — Categoria aceita `parentId` sem validar ownership

Arquivos:

- `app/api/categories/route.ts`
- `app/api/categories/[id]/route.ts`
- `lib/db/data-access.ts`

Problema: criação/edição de categoria persiste `parentId` sem garantir que categoria pai pertence ao mesmo `userId`.

Correção esperada: validar `parentId` com `getCategoryById(userId, parentId)` e impedir autorreferência/ciclo quando aplicável.

### BLOCK-04 — Faturas e obrigações aceitam IDs financeiros relacionados sem validar ownership

Arquivos:

- `app/api/credit-card-bills/route.ts`
- `app/api/credit-card-bills/[id]/route.ts`
- `app/api/credit-card-bills/[id]/pay/route.ts`
- `app/api/obligations/route.ts`
- `app/api/obligations/[id]/route.ts`
- `lib/db/credit-card-bills.ts`
- `lib/db/obligations.ts`

Problema: `accountId`, `paymentTransactionId`, `transactionId` e `creditCardBillId` podem ser aceitos sem validação explícita de `userId` nos serviços.

Correção esperada: adicionar validação centralizada de vínculos financeiros antes de insert/update.

### BLOCK-05 — Metas aceitam `linkedAccountId` sem validar ownership

Arquivos:

- `app/api/savings-goals/route.ts`
- `app/api/savings-goals/[id]/route.ts`
- `lib/db/data-access.ts`

Problema: criação/edição de meta pode vincular conta de outro usuário se ID for conhecido.

Correção esperada: validar `linkedAccountId` com `getAccountById(userId, linkedAccountId)` antes de persistir.

## Findings não bloqueantes da Fase 1

### FLAG-01 — Rate limit cobre somente autenticação

`proxy.ts` define limites para `/api/auth/login` e `/api/auth/register`. PRD exige rate limit também para importação, parse de PDF/CSV e mutações financeiras críticas.

### FLAG-02 — Registro não gera audit log explícito

`app/api/auth/register/route.ts` cria usuário e sessão, mas não chama `logAuditEvent({ action: "REGISTER" })` no handler.

### FLAG-03 — Login registra email inexistente em `console.warn`

`app/api/auth/login/route.ts` imprime email submetido quando usuário não existe. Não é segredo, mas é dado pessoal e deve ser evitado em logs operacionais.

### FLAG-04 — Testes cross-user ainda não cobrem matriz completa

Os controles observados dependem de convenção (`userId` passado para serviços). A Fase 1 precisa testes com dois usuários para rotas bloqueantes acima.

## Próximo trabalho recomendado

1. Criar harness de teste com dois usuários e recursos isolados.
2. Cobrir primeiro rotas de maior risco: import confirm e transactions.
3. Centralizar validação de ownership de IDs relacionados em helpers reutilizáveis.
4. Adicionar rate limit para importações e mutações financeiras após correções de ownership.
