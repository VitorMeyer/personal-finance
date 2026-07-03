# Task Context: Obrigações no Orçamento, Metas e Dashboard

Session ID: 2026-07-02-obrigacoes-orcamento-metas
Created: 2026-07-02T00:00:00-03:00
Status: in_progress

## Current Request

Salvar PRD detalhado da alteração de obrigações no orçamento/metas/dashboard e gerar tasks com TaskManager. Cada task deve ser rastreável e commitável individualmente para permitir reversão.

## Context Files (Standards to Follow)

- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/workflows/feature-breakdown.md
- .opencode/context/project-intelligence/financial-domain-model.md
- .opencode/context/project-intelligence/business-domain.md
- .opencode/context/project-intelligence/business-tech-bridge.md
- .opencode/context/project-intelligence/technical-domain.md
- .opencode/context/project-intelligence/living-notes.md
- DESIGN.md
- AGENTS.md
- graphify-out/GRAPH_REPORT.md

## Reference Files (Source Material to Look At)

- .planning/PRD-obrigacoes-orcamento-metas.md
- lib/db/schema.ts
- lib/db/obligations.ts
- lib/db/data-access.ts
- lib/finance/obligations.ts
- lib/finance/cashflow.ts
- lib/finance/budget-impact.ts
- lib/validations/obligation.ts
- lib/validations/transaction.ts
- app/obligations/page.tsx
- app/api/obligations/route.ts
- app/api/obligations/[id]/pay/route.ts
- components/obligations/ObligationsPageClient.tsx
- components/transactions/TransactionForm.tsx
- app/page.tsx
- components/dashboard/*
- app/budgets/page.tsx
- components/budgets/*

## External Docs Fetched

None. No new external package requested.

## Components

- Data model: expand `obligations` with title, category, account, context and future recurrence fields.
- Domain logic: urgency classification, obligation payment/receiving flow, income as receivable.
- API/data access: create/update/list obligations, pay/receive obligation by creating transaction.
- UI: dashboard urgent obligations table, budgets/metas layout, obligations table/form, payment sheet.
- Validation/tests: Zod schemas, unit/domain tests, data-access/API behavior tests where feasible.

## Constraints

- Follow three-dimensional financial model: consumption, obligations, cashflow.
- Do not persist overdue; derive it from `status === pending && dueDate < today`.
- Do not create obligation per credit-card purchase; credit-card bill remains aggregate obligation.
- Use semantic design tokens from DESIGN.md; avoid raw hardcoded colors when token exists.
- Each implementation subtask should be independently commit-ready.
- Each subtask must include validation command(s) and suggested commit message.
- Stop on validation failure; report and ask approval before fixes.

## Exit Criteria

- [ ] PRD saved in `.planning/PRD-obrigacoes-orcamento-metas.md`.
- [ ] TaskManager creates `.tmp/tasks/obrigacoes-orcamento-metas/task.json` and subtask files.
- [ ] Subtasks are atomic, dependency-aware, and each has explicit validation and commit boundary.
- [ ] Plan covers all impacted screens and flows from PRD.
