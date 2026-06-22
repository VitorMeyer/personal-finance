# Task Context: Fase 3 — Inteligência de transações e drilldowns

Session ID: 2026-06-11-phase-3-transaction-insights
Created: 2026-06-11T00:00:00-03:00
Status: in_progress

## Current Request
já para a próxima parte; continuar usando subagents para codar.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/standards/test-coverage.md
- .opencode/context/project-intelligence/business-domain.md
- .opencode/context/project-intelligence/technical-domain.md
- .opencode/context/project-intelligence/business-tech-bridge.md
- .opencode/context/project-intelligence/decisions-log.md
- DESIGN.md
- graphify-out/GRAPH_REPORT.md

## Reference Files (Source Material to Look At)
- types/finance.ts
- data/mock-finance.ts
- lib/finance/aggregations.ts
- lib/finance/filters.ts
- lib/finance/aggregations.test.ts
- components/dashboard/DashboardView.tsx
- components/dashboard/TransactionList.tsx
- components/dashboard/TransactionItem.tsx
- components/dashboard/formatters.ts
- components/ui/SectionHeader.tsx
- app/page.tsx
- app/globals.css
- package.json

## External Docs Fetched
None. No new external libraries planned.

## Components
- Category spending breakdown
- Tag spending breakdown
- Recurring/installment/reimbursement insights
- Transaction metadata badges/status
- Empty states for filtered dashboard sections

## Constraints
- Use subagents for coding tasks.
- Keep business logic in pure utility functions with tests.
- Avoid new dependencies unless approved.
- Preserve accessible green/orange semantic UI with non-color cues.
- Keep files below 200 lines where feasible.

## Exit Criteria
- [ ] Category and tag breakdowns derive from filtered transactions.
- [ ] Recurrence, installment and reimbursement insights are visible.
- [ ] Transaction rows show meaningful metadata badges/status.
- [ ] Empty states are clear when filters remove all data.
- [ ] Finance insight aggregations have tests.
- [ ] npm test, lint and build pass.
- [ ] graphify update . runs after modifications.
