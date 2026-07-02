# Task Context: Renda recorrente

Session ID: 2026-06-29-renda-recorrente
Created: 2026-06-29T21:06:26Z
Status: completed

## Current Request
Na parte de rendas, organizar para que uma renda possa ser cadastrada como recorrente, entrando como previsão nos meses seguintes. Um toggle entre recorrente ou não.

Follow-up: recorrência também deve existir no orçamento, onde renda planejada é cadastrada. PRD salvo em `.tmp/sessions/2026-06-29-renda-recorrente/PRD-budget-recurring-income.md`.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/workflows/component-planning.md
- .opencode/context/development/frontend/navigation.md
- DESIGN.md
- graphify-out/GRAPH_REPORT.md

## Reference Files (Source Material to Look At)
- components/transactions/TransactionForm.tsx
- lib/finance/dashboard-charts.ts
- lib/finance/dashboard-charts.test.ts
- .tmp/sessions/2026-06-29-renda-recorrente/PRD-budget-recurring-income.md
- lib/budgets/types.ts
- lib/budgets/calculations.ts
- lib/validations/budget.ts
- lib/db/schema.ts
- lib/db/data-access.ts
- lib/db/converters.ts
- app/api/budgets/route.ts
- app/api/budgets/copy-previous/route.ts
- components/budgets/BudgetsPageClient.tsx
- components/budgets/IncomeBudgetTable.tsx
- types/finance.ts
- lib/validations/transaction.ts
- app/api/transactions/route.ts
- lib/db/data-access.ts
- lib/db/converters.ts

## External Docs Fetched
None. Existing recurrence infrastructure already present.

## Components
- Transaction form recurrence toggle for income transactions.
- Monthly cashflow projection for recurring income.
- Tests for recurring income projection.
- Budget income recurrence data model.
- Budget API validation and persistence.
- Budget income table recurrence UX.
- Budget planned income inheritance/projection.

## Constraints
- No database migration expected; recurrenceJson and projectionStatus already exist.
- Use existing shadcn/ui form patterns and semantic tokens.
- Keep implementation small, pure where possible, and incremental.
- Run validation after each implementation step.
- Run graphify update after code changes.
- Budget recurrence needs a DB migration; `monthlyBudgets` does not currently store recurrence.

## Exit Criteria
- [x] Income transaction can be marked recurring via toggle.
- [x] Recurrence data persists through existing create/edit flow.
- [x] Future monthly cashflow includes recurring income as projection.
- [x] Relevant tests pass.
- [x] Graphify graph updated after modifications.
- [x] TaskManager generates task breakdown for budget recurring income PRD.
- [x] Budget income recurrence tasks completed.
- [x] Relevant focused tests, typecheck, lint, and graphify update completed.
