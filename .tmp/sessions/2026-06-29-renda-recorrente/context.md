# Task Context: Renda recorrente

Session ID: 2026-06-29-renda-recorrente
Created: 2026-06-29T21:06:26Z
Status: completed

## Current Request
Na parte de rendas, organizar para que uma renda possa ser cadastrada como recorrente, entrando como previsão nos meses seguintes. Um toggle entre recorrente ou não.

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

## Constraints
- No database migration expected; recurrenceJson and projectionStatus already exist.
- Use existing shadcn/ui form patterns and semantic tokens.
- Keep implementation small, pure where possible, and incremental.
- Run validation after each implementation step.
- Run graphify update after code changes.

## Exit Criteria
- [x] Income transaction can be marked recurring via toggle.
- [x] Recurrence data persists through existing create/edit flow.
- [x] Future monthly cashflow includes recurring income as projection.
- [x] Relevant tests pass.
- [x] Graphify graph updated after modifications.
