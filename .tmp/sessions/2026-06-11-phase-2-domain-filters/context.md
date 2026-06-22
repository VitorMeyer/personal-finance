# Task Context: Fase 2 — Modelo financeiro + filtros/agregações

Session ID: 2026-06-11-phase-2-domain-filters
Created: 2026-06-11T00:00:00-03:00
Status: in_progress

## Current Request
Vamos para a próxima fase; usar subagents para codar.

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
- app/page.tsx
- app/globals.css
- types/finance.ts
- data/mock-finance.ts
- components/dashboard/PortfolioHeader.tsx
- components/dashboard/FinancialMetricCard.tsx
- components/dashboard/MiniChart.tsx
- components/dashboard/TransactionList.tsx
- components/dashboard/TransactionItem.tsx
- components/dashboard/formatters.ts
- components/ui/SectionHeader.tsx
- package.json
- tsconfig.json

## External Docs Fetched
None. No new external libraries planned.

## Components
- Expanded finance domain model
- Mock finance dataset aligned to domain
- Pure aggregation/filter utilities
- Dashboard filters UI
- Dashboard composition from calculated metrics

## Constraints
- Use subagents for coding tasks.
- Keep functions pure and testable.
- Avoid adding dependencies unless approved.
- Maintain dark fintech visual direction and accessibility.
- Keep source files under 200 lines where feasible.

## Exit Criteria
- [ ] Finance model supports accounts, categories, tags, context, recurrence, installments, reimbursements.
- [ ] Dashboard metrics are calculated from transaction data.
- [ ] Dashboard supports simple filters by period, context and type.
- [ ] Aggregation/filter logic is testable and covered by tests if tooling exists or lightweight node tests are added.
- [ ] npm run lint passes.
- [ ] npm run build passes.
- [ ] graphify update . runs after modifications.
