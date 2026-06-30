# Task Context: Credit Card Financial Pipeline

Session ID: 2026-06-25-credit-card-financial-pipeline
Created: 2026-06-25T00:00:00Z
Status: in_progress

## Current Request
Implementar `.tmp/tasks/credit-card-financial-pipeline/` começando pelo primeiro batch aprovado.

## Context Files (Standards to Follow)
- `.opencode/context/core/standards/code-quality.md`
- `.opencode/context/project-intelligence/technical-domain.md`
- `.opencode/context/project-intelligence/financial-domain-model.md`
- `.opencode/context/project-intelligence/decisions-log.md`
- `.opencode/context/project-intelligence/business-domain.md`
- `.opencode/context/project-intelligence/business-tech-bridge.md`

## Reference Files (Source Material to Look At)
- `graphify-out/GRAPH_REPORT.md`
- `.tmp/tasks/credit-card-financial-pipeline/task.json`
- `.tmp/tasks/credit-card-financial-pipeline/subtask_01.json`
- `.tmp/tasks/credit-card-financial-pipeline/subtask_03.json`
- `lib/db/schema.ts`
- `types/finance.ts`
- `package.json`

## External Docs Fetched
None.

## Components
- Drizzle PostgreSQL schema
- Installment plan persistence model
- Credit card bill uniqueness constraint

## Constraints
- TypeScript strict.
- Use Drizzle query/schema builders; no raw SQL in app code.
- Monetary values are integer cents.
- User-scoped data with `user_id` on financial tables.
- Execute incrementally; first approved batch is subtasks 01 and 03 only.
- Stop on validation failure and request approval before fixes.

## Exit Criteria
- [x] `installment_plans` table exists with required fields and indexes.
- [x] `DbInstallmentPlan` and `NewDbInstallmentPlan` are exported.
- [x] `credit_card_bills` has unique index on `(userId, accountId, referenceYear, referenceMonth)`.
- [x] First batch validation runs and result is reported.
- [x] `transactions` table has installment projection fields and indexes.
- [x] `lib/finance/credit-card-pipeline.ts` core service exists with `getOrCreateBillForDate`.
- [x] `createInstallmentPlan` persists plan and generates projected installment transactions.
- [x] `recalculateBillsForTransactions` updates affected bill totals from linked transactions.
- [x] `POST /api/transactions` auto-links single credit card expenses to bills and recalculates totals.
- [x] `POST /api/transactions` creates installment plans for credit card purchases with `installmentCount > 1`.
- [x] `POST /api/import/confirm` links imported credit card expenses to bills and recalculates affected totals.
- [x] Imported credit card installments reconcile into installment plans and projected transactions.
- [x] Budget impact includes installments in bill/payment month with projected installment visibility.
- [x] Cashflow projections include future projected installments in their bill expected payment month.
- [x] Unit tests cover installment plan records, transaction records, bill references, and bill total recalculation.
- [x] Integration tests cover imported installment reconciliation, partial plans, completion status, bill totals, and budget impact.
