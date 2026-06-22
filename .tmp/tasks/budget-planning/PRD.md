# PRD — Monthly Budget Planning

## Problem statement
Users can track transactions and dashboard spending, but they cannot plan a month before spending happens. The product needs a zero-based monthly planning workflow that separates money intended for near-term spending from money reserved in savings goals/caixinhas.

## User goals
- Plan spending by month, year, and context (`business`/`personal`).
- Set an explicit total monthly budget/available amount and see whether all money is allocated.
- Budget monthly spending per expense category and compare planned vs actual transactions.
- Manage savings goals separately from spending budgets so future reserves are not shown as PIX/card spending.
- Copy a previous month to reduce setup time.

## Product model
### Zero-based monthly planning
- Monthly available amount = explicit total budget or expected income for selected context/month.
- Total planned allocations = category spending budgets + planned savings goal contributions.
- Unallocated = monthly available amount - total planned allocations.
- Negative unallocated is overallocated and must be clearly flagged.

### Monthly category spending budgets
- One planned amount per context/month/category.
- Only expense categories participate in the spending budget table.
- Actual spent is derived from transactions in the selected context/month/category.

### Savings goals / caixinhas
- Goal records represent future reserves, not immediate spending.
- Goal allocations/contributions represent the planned amount to reserve in a month.
- Goal progress uses target amount and current saved amount; monthly contribution affects zero-based allocation.

## UX flows for `/budgets`
1. User opens `/budgets` from sidebar “Orçamento”.
2. Page shows tabs: `Empresa` and `Conta pessoal`, preserving existing context patterns.
3. User selects year and month.
4. Summary cards show: Renda/Orçamento total, Total planejado para gastos, Total reservado para metas, Total gasto, Resta pra gastar, Não alocado/Excedido.
5. User edits `Orçamento total` for the selected month/context.
6. Spending table lists expense categories with icon/name, planned amount input, actual spent, remaining, progress, and status badge.
7. User clicks “Copiar mês anterior” to duplicate prior category budgets and goal allocations into selected month when no conflicting records exist, or after confirmation when overwriting.
8. Savings goals section lists goal name, target, current saved, monthly contribution, remaining to goal, due date, linked account if present, and progress.

## Data model proposal
### `monthly_budgets`
- `id` text primary key
- `context` text enum: `business`/`personal`
- `year` integer
- `month` integer (1-12)
- `total_budget_amount` integer cents, default 0
- `category_id` text nullable references categories.id
- `planned_amount` integer cents, default 0
- `created_at`, `updated_at`
- Unique row model option: one row per category plus one summary row where `category_id` is null.
- Preferred alternative: split header and lines into `monthly_budget_headers` and `monthly_budget_categories` if cleaner for constraints.

### `savings_goals`
- `id` text primary key
- `context` text enum
- `name` text
- `target_amount` integer cents
- `current_saved_amount` integer cents default 0
- `due_date` text nullable
- `linked_account_id` text nullable references accounts.id
- `status` text enum: `active`/`paused`/`completed`/`archived`
- `created_at`, `updated_at`

### `savings_goal_contributions`
- `id` text primary key
- `goal_id` text references savings_goals.id
- `context` text enum
- `year` integer
- `month` integer
- `planned_amount` integer cents default 0
- `actual_amount` integer cents nullable for later reconciliation
- `created_at`, `updated_at`
- Unique `(goal_id, year, month)`.

## API/data-access requirements
- Add Zod schemas for budget month params, category budget upserts, total budget updates, savings goals, and monthly contributions.
- Add data-access functions to fetch a full budget plan for context/year/month, upsert total budget, upsert category budgets, copy previous month, manage savings goals, and upsert monthly goal contributions.
- Add API routes under `/api/budgets` and `/api/savings-goals` or server actions consistent with existing project patterns.
- All amounts must use cents internally and formatted currency only in UI.

## Dashboard integration
- Dashboard “Total orçado”, “Resta pra gastar”, and category budget table must use monthly budget records for the selected period/context.
- Dashboard spending remains derived from transactions.
- If no budget exists for the selected month, dashboard shows zero planned values and a CTA/link to `/budgets`.

## Non-goals
- Automatic “Sugerir pela média” generation.
- Bank/savings account reconciliation automation.
- Recurring budget templates beyond copying previous month.
- Multi-currency support.
- Dedicated `/goals` route; savings goals can live inside `/budgets` initially.

## Staged rollout
1. Schema, validation, pure calculation helpers, and data-access layer.
2. API/server actions for monthly plan operations.
3. `/budgets` page with manual budget editing and savings goals.
4. Dashboard integration.
5. Tests, validation, graph update, and polish.

## Acceptance criteria
- `/budgets` supports Empresa/Pessoal tabs and month/year selection.
- Users can set total monthly budget, category planned amounts, and monthly savings contributions.
- Spending budgets and savings goals are visually and semantically separate.
- Zero-based unallocated/overallocated amount is computed and displayed.
- Copy previous month duplicates category plans and savings allocations.
- Dashboard reads real monthly budget records.
- `npm run lint`, `npm run build`, and `graphify update .` pass after implementation.
