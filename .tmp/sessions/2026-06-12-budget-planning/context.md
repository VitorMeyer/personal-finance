# Task Context: Monthly Budget Planning Feature

Session ID: 2026-06-12-budget-planning
Created: 2026-06-12
Status: in_progress

## Current Request
Create an implementation PRD and task breakdown for a monthly budgeting feature to be executed in another session. The user wants a model combining:
- Zero-based monthly budgeting: balance planned allocations so monthly expenses/goals do not exceed monthly inflows.
- Monthly category budgets: define planned amounts per category each month.
- Copy previous month budget button.
- Explicit total budget amount.
- Separate monthly spending budgets from savings goals: monthly spending is for money that will be spent via credit card/PIX; savings goals are money that should be set aside in savings “caixinhas”/envelopes for future use.

## Context Files (Standards to Follow)
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/standards/documentation.md
- .opencode/context/core/workflows/task-delegation-basics.md

## Reference Files (Source Material)
- graphify-out/GRAPH_REPORT.md — project map; key nodes include Account, Category, Transaction, formatCurrency, getAllAccounts, getAllCategories.
- DESIGN.md — shadcn/ui finance dashboard design direction.
- types/finance.ts — existing Account, Category, Transaction types.
- lib/db/schema.ts — Drizzle SQLite schema for accounts, categories, transactions, import batches.
- lib/db/data-access.ts — current data access functions.
- lib/validations/transaction.ts — Zod validation pattern.
- app/page.tsx and components/dashboard/DashboardView.tsx — dashboard currently shows Total orçado, Resta pra gastar, Total gasto and category budget table but does not yet use real budget records.
- components/categories/CategoryListClient.tsx — categories have business/personal tabs and cards.
- components/accounts/AccountListClient.tsx — accounts have business/personal tabs and cards.
- app/layout.tsx and components/app-sidebar.tsx — sidebar navigation should receive a new Budget/Orçamento route when implemented.
- components/ui/* — shadcn/ui components available: tabs, card, table, select, button, badge, progress may need adding.

## Existing Product Model
- Contexts: `personal` and `business`.
- Category kinds: `income`, `expense`, `transfer`.
- Account types include checking, savings, credit_card, cash, investment, loan, other.
- Transactions already have categoryId, type, date, context, amount.

## Product Direction
The budgeting feature should separate two concepts:

1. Monthly Spending Budget
   - For money expected to be spent in the selected month.
   - Examples: Alimentação, Transporte, Moradia, Software, Impostos.
   - Compared against actual transactions for the selected month.
   - Displays planned, spent, remaining, progress, status.

2. Savings Goals / Caixinhas
   - For money set aside toward future goals, not immediately spent.
   - Examples: IPVA, viagem, reserva de emergência, computador, impostos futuros.
   - Has target amount, current saved amount, monthly contribution, optional due date, linked savings/investment account optional.
   - Should not be mixed with monthly spending “spent via PIX/card”.

Zero-based principle:
- User can see monthly income/available amount.
- Total planned allocations = spending budgets + planned savings contributions.
- System should show unallocated/overallocated amount so user can balance the month.

## Suggested Routes
- `/budgets` — Monthly Budget screen.
- Optional later: `/goals` or a Goals tab inside `/budgets`.

## Core UX Requirements
- Tabs: Empresa / Conta pessoal.
- Year/month selectors.
- Summary cards:
  - Renda prevista or Renda do mês.
  - Orçamento total.
  - Total planejado para gastos.
  - Total reservado para metas.
  - Total gasto.
  - Resta pra gastar.
  - Não alocado / Excedido.
- Spending budget table:
  - Icon, category, planned amount editable, actual spent, remaining, progress, status.
- Savings goals section/table:
  - Goal name, target amount, current saved amount, monthly contribution, remaining to goal, due date, progress.
- Button: “Copiar mês anterior”.
- Button: “Sugerir pela média” can be a later enhancement.

## Data Modeling Expectations
Propose schema additions with Drizzle SQLite:
- monthly_budgets for monthly category planned amounts.
- savings_goals for future savings goals.
- savings_goal_contributions or monthly goal allocations if needed.

Include API/data-access tasks and validation tasks.

## Constraints
- Follow code-quality standards: modular, functional, small components, pure calculation helpers.
- Use shadcn/ui components and DESIGN.md tokens.
- Preserve existing business/personal context pattern.
- Build should pass `npm run lint` and `npm run build`.
- After code changes, run `graphify update .`.

## Expected Deliverables From TaskManager
- Write a PRD document in `.tmp/tasks/budget-planning/PRD.md` or equivalent task output location.
- Create `.tmp/tasks/budget-planning/task.json` and atomic `subtask_NN.json` files.
- Include dependency order and mark parallel-safe tasks.
- Include exact files likely to be modified/created.
- Include acceptance criteria and validation commands.

## Exit Criteria
- [ ] PRD captures monthly budgets + savings goals separation.
- [ ] Task breakdown can be handed to another agent/session.
- [ ] Tasks include schema, data access, APIs, UI, dashboard integration, tests/validation.
