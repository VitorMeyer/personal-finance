# Task Context: Padronizar Valores Monetários em Centavos

Session ID: 2026-06-14-padronizar-valores-centavos
Created: 2026-06-14T00:00:00-03:00
Status: in_progress

## Current Request

O usuário quer padronizar todos os valores monetários do projeto para centavos, corrigir os bugs relacionados a escala monetária e melhorar os helpers. Pedido original: "vamos padronizar tudo para centavos e corrigir os bugs e os helpers, crie toda a lista de tarefas @TaskManager".

Contexto do bug reportado: na tela de orçamento, ao digitar `800,00`, o sistema exibe/calcula como se fosse `80.000,00` em alguns campos, indicando mistura entre valores em centavos e valores decimais/reais.

## Context Files (Standards to Follow)

- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/core/standards/test-coverage.md`
- `.opencode/context/core/workflows/feature-breakdown.md`
- `.opencode/context/core/workflows/task-delegation-basics.md`
- `.opencode/context/core/workflows/component-planning.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/business-domain.md`

## Reference Files (Source Material to Look At)

- `graphify-out/GRAPH_REPORT.md` — mapa primário do codebase; `formatCurrency()` é god node relevante.
- `lib/db/schema.ts` — schema SQLite/Drizzle; `accounts.balance` e `transactions.amount` usam `real`, enquanto budgets/savings já usam `integer`.
- `lib/db/data-access.ts` — persistência e leitura de accounts, transactions, budgets e savings.
- `lib/db/converters.ts` — conversões de rows do banco para tipos de domínio.
- `lib/db/seed.ts` — dados iniciais que provavelmente usam decimais.
- `types/finance.ts` — tipos centrais financeiros.
- `lib/finance/currency.ts` — helpers existentes `decimalToCents()` e `centsToDecimal()`.
- `components/shared/MoneyInput.tsx` — input monetário existente, já orientado a centavos.
- `components/dashboard/formatters.ts` — `formatCurrency()` usado amplamente; bug provável por formatar centavos como reais.
- `lib/validations/transaction.ts` — validação de transações.
- `lib/validations/account.ts` — validação de contas.
- `lib/validations/budget.ts` — validação de orçamento, já usa centavos.
- `lib/validations/import.ts` — validação de importação.
- `components/transactions/TransactionForm.tsx` — formulário de transação, provável uso de `parseFloat`.
- `components/accounts/AccountForm.tsx` — formulário de conta, provável uso de `parseFloat`.
- `components/budgets/SavingsGoalForm.tsx` — possível duplicação de helpers de moeda.
- `components/budgets/SpendingBudgetTable.tsx` — tela onde o bug de orçamento aparece.
- `components/budgets/IncomeBudgetTable.tsx` — valores planejados/realizados de orçamento.
- `components/budgets/SavingsGoalsSection.tsx` — valores de metas.
- `components/budgets/BudgetSummaryCards.tsx` — cards de resumo de orçamento.
- `components/budgets/BudgetsPageClient.tsx` — orquestra fluxo de orçamento.
- `lib/budgets/calculations.ts` — cálculos de budget que hoje misturam transações decimais com budgets em centavos.
- `lib/finance/aggregations.ts` — agregações financeiras do dashboard.
- `lib/import/csv-parser.ts` — parser de importação CSV.
- `lib/import/normalizer.ts` — normalização de linhas importadas para transações.
- `data/mock-finance.ts` — mocks financeiros possivelmente em decimal.
- `lib/finance/aggregations.test.ts` — testes a atualizar para centavos.
- `lib/finance/filters.test.ts` — testes que podem conter valores monetários.
- `package.json` — scripts de validação disponíveis.

## External Docs Fetched

Nenhum. A tarefa é interna ao codebase e não exige documentação externa no momento.

## Components

- **Money representation** — padrão único: valores monetários internos como `integer` em centavos.
- **Database schema and migration** — migrar campos `real` monetários para `integer` e converter dados existentes.
- **Currency helpers** — centralizar parse, formatação e conversão; remover duplicações.
- **Validation layer** — garantir que entradas monetárias aceitem apenas inteiros em centavos após conversão na UI/importação.
- **Forms and UI inputs** — usar `MoneyInput`/helpers em contas e transações; manter budgets/savings consistentes.
- **Formatters and display** — exibir centavos corretamente em dashboard, budgets, listas, cards e gráficos.
- **Business calculations** — somas/comparações sempre em centavos, sem misturar escala.
- **Import pipeline** — converter CSV/linhas importadas para centavos antes de persistir/validar.
- **Seeds, mocks and tests** — atualizar fixtures e testes para centavos.
- **Validation and graph update** — rodar testes/build/lint e atualizar graphify após mudanças.

## Constraints

- Seguir TypeScript strict e evitar `any`.
- Preferir funções puras, pequenas e reutilizáveis para conversão monetária.
- Não usar `float/real` para valores monetários após a padronização.
- Evitar `parseFloat()` direto em campos monetários da UI.
- Planejar migração de dados com rollback/backup ou estratégia segura.
- Não quebrar fluxos existentes: dashboard, contas, transações, orçamento, metas e importação.
- Separar `context_files` (standards) de `reference_files` (código fonte) em todos os subtasks.
- Marcar tarefas paralelas apenas quando não editarem os mesmos arquivos nem dependerem de decisões pendentes.

## Acceptance Criteria

- [ ] Todos os campos monetários persistidos usam `integer` em centavos.
- [ ] `accounts.balance` e `transactions.amount` são migrados de decimal/real para centavos/integer.
- [ ] Helpers monetários centralizados cobrem parse BR, conversão e formatação.
- [ ] `formatCurrency()` ou equivalente exibe centavos corretamente como BRL.
- [ ] Formulários de conta, transação, orçamento e metas enviam centavos para APIs/data layer.
- [ ] Validações Zod rejeitam valores monetários não inteiros nas bordas internas.
- [ ] Importação converte valores decimais do CSV para centavos antes de persistir.
- [ ] Cálculos de orçamento, dashboard e agregações usam uma escala única.
- [ ] Seeds, mocks e testes estão atualizados para valores em centavos.
- [ ] Não existem usos diretos de `parseFloat()` para campos monetários sem helper aprovado.
- [ ] Cenário do bug é resolvido: digitar `800,00` em orçamento exibe/resta como `R$ 800,00` e não `R$ 80.000,00`.
- [ ] Validação final inclui lint/typecheck/test/build conforme scripts disponíveis.
- [ ] Após modificar código, executar `graphify update .` para atualizar o grafo.

## TaskManager Instructions

Criar `.tmp/tasks/padronizar-valores-centavos/task.json` e subtasks `subtask_NN.json`.

O breakdown deve ser incremental e seguro, com fases nesta ordem recomendada:

1. Auditoria final e desenho do contrato monetário.
2. Helpers e formatação centralizada.
3. Schema/migração de banco.
4. Validações e tipos.
5. Data access/converters/seeds.
6. UI forms e componentes de exibição.
7. Importação CSV/normalização.
8. Cálculos/agregações/dashboard/budget.
9. Testes, fixtures e validação completa.

Cada subtask deve conter:
- `context_files`: somente os paths em "Context Files".
- `reference_files`: somente os arquivos de código relevantes.
- dependências explícitas via `depends_on`.
- `parallel: true` apenas para tarefas independentes.
- critérios de aceitação objetivos e comandos de validação sugeridos.

Não implementar código; apenas criar a lista de tarefas estruturada.

## Progress

- [x] Contexto descoberto via ContextScout.
- [x] Sessão inicializada.
- [ ] Tasks criadas pelo TaskManager.
- [ ] Plano aprovado para execução.
