# Task Context: Dashboard Refactoring

Session ID: 2026-06-24-dashboard-refactor
Created: 2026-06-24T10:00:00.000Z
Status: in_progress

## Current Request
Refatorar o dashboard da aplicação:
1. Remover as 3 visualizações (Consumo/Orçamento/Fluxo de caixa) → visão única unificada
2. Gráfico de fluxo mensal: barras stacked mostrando planned vs actual (real sólido embaixo, planejado zebrado/claro em cima)
3. Gastos de cartão de crédito devem entrar na data de pagamento da fatura (dueDate/expectedPaymentDate), não na data da compra
4. Separar componentes, extrair custom hooks, usar 100% shadcn/ui

## Context Files (Standards to Follow)
- .opencode/context/project-intelligence/technical-domain.md
- .opencode/context/project-intelligence/financial-domain-model.md
- .opencode/context/project-intelligence/decisions-log.md
- .opencode/context/core/standards/code-quality.md
- DESIGN.md
- .opencode/context/ui/web/react-patterns.md
- .opencode/context/project-intelligence/business-tech-bridge.md
- .opencode/context/ui/web/design-systems.md
- .opencode/context/core/workflows/feature-breakdown.md
- .opencode/context/development/principles/clean-code.md
- .opencode/context/core/workflows/task-delegation-basics.md
- .opencode/context/project-intelligence/navigation.md

## Reference Files (Source Material to Look At)
- components/dashboard/DashboardView.tsx — god component de 511 linhas a ser quebrado
- components/dashboard/DashboardCharts.tsx — 3 gráficos (MonthlyCashflowChart, BudgetPieChartCard, CategoryRemainingChartCard)
- components/dashboard/FinancialMetricCard.tsx — órfão, não usado, CSS puro
- components/dashboard/TransactionInsightCards.tsx — CSS puro
- components/dashboard/TransactionList.tsx — CSS puro
- components/dashboard/TransactionItem.tsx — CSS puro
- components/dashboard/PortfolioHeader.tsx — CSS puro
- components/dashboard/MiniChart.tsx — CSS puro
- components/dashboard/formatters.ts — formatCurrency, getTransactionMetadataBadges, etc.
- app/page.tsx — server component entry point
- lib/finance/dashboard-charts.ts — buildMonthlyCashflowSeries, buildBudgetPieData, buildCategoryRemainingData
- lib/finance/cashflow.ts — getRealizedCashflow, getProjectedCashflow (já lida com cartão via dueDate)
- lib/finance/credit-card-bills.ts — calculateBillPeriod, getBillReference
- lib/budgets/calculations.ts — funções puras de orçamento
- types/finance.ts — todos os tipos
- lib/db/data-access.ts — getAllAccounts, getAllTransactions, getMonthlyBudgetPlan, getCreditCardBills

## Components

### Nova estrutura de arquivos
```
components/dashboard/
  DashboardView.tsx              — Orquestrador (~80 linhas)
  MetricCard.tsx                 — Extraído do inline
  BudgetStatusBadge.tsx          — Extraído do inline
  ProgressBar.tsx                — Extraído do inline
  BudgetCategoryTable.tsx        — Tabela extraída
  SummaryTables.tsx              — Tabelas Resumo + Rendas
  MonthlyCashflowChart.tsx       — Atualizado: stacked planned vs actual
  BudgetPieChart.tsx             — Movido de DashboardCharts.tsx
  CategoryRemainingChart.tsx     — Movido de DashboardCharts.tsx
  EmptyChartState.tsx            — Extraído de DashboardCharts.tsx

hooks/
  useDashboardData.ts            — Agregação (ex-useMemo monolítico)
  useBudgetPlan.ts               — Fetch/refresh orçamento
  useCashflowData.ts             — Fetch fluxo de caixa
  usePlannedVsActual.ts          — Planned vs actual com cartão

lib/shared/
  date-utils.ts                  — toDate, isInMonth, getLatestTransactionDate
  transaction-utils.ts           — sumTransactions, sumAccountBalances
```

## Constraints
- Arquivos pequenos: <100 linhas ideal, <50 preferível (code-quality.md)
- 100% shadcn/ui — remover CSS puro do dashboard
- Server component pattern: page.tsx busca dados, passa p/ view component
- Custom hooks p/ lógica reutilizável
- Cartão de crédito: agregar como fatura (CreditCardBill), não transação individual
- Consumo (transaction.date) ≠ fluxo de caixa (paidAt/dueDate)
- kebab-case files, PascalCase components, camelCase functions
- Manter lib/budgets/calculations.ts e types/finance.ts sem alterações
- APIs (/api/budgets, /api/transactions) sem alterações

## Exit Criteria
- [ ] DashboardView.tsx < 100 linhas, sem sub-componentes inline
- [ ] 3 tabs removidas, visão única implementada
- [ ] Gráfico de fluxo mensal mostra stacked bars planned vs actual
- [ ] Cartão de crédito usa data de pagamento (dueDate/expectedPaymentDate)
- [ ] Todos componentes do dashboard usam shadcn/ui
- [ ] Custom hooks extraídos e funcionais
- [ ] date-utils.ts e transaction-utils.ts criados e usados por todos
- [ ] app/page.tsx atualizado com nova interface
- [ ] Sem regressão nos tipos (type-check passa)
- [ ] Componentes órfãos (FinancialMetricCard) removidos ou migrados
