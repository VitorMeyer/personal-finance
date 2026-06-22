# Task Context: UX Navigation and Settings Flow

Session ID: 2026-06-16-ux-navigation-settings
Created: 2026-06-16T00:00:00-03:00
Status: in_progress

## Current Request
Implementar o plano técnico para simplificar o fluxo do app: navegação principal com Dashboard, Transações, Importação e Configurações; mover Contas, Categorias, Tags e Orçamento para Configurações; detalhar e respeitar a estrutura visual proposta.

## Context Files (Standards to Follow)
- graphify-out/GRAPH_REPORT.md
- DESIGN.md
- .opencode/context/core/standards/code-quality.md
- .opencode/context/core/workflows/component-planning.md
- .opencode/context/core/standards/documentation.md
- .opencode/context/project-intelligence/business-domain.md
- .opencode/context/project-intelligence/business-tech-bridge.md
- .opencode/context/project-intelligence/decisions-log.md
- .opencode/context/project-intelligence/living-notes.md
- .opencode/context/project-intelligence/technical-domain.md

## Reference Files (Source Material to Look At)
- components/app-sidebar.tsx
- app/page.tsx
- app/import/page.tsx
- app/import/new/page.tsx
- app/accounts/page.tsx
- app/accounts/new/page.tsx
- app/accounts/[id]/edit/page.tsx
- app/categories/page.tsx
- app/categories/new/page.tsx
- app/categories/[id]/edit/page.tsx
- app/tags/page.tsx
- app/tags/new/page.tsx
- app/tags/[id]/edit/page.tsx
- app/budgets/page.tsx
- components/accounts/AccountListClient.tsx
- components/categories/CategoryListClient.tsx
- components/tags/TagListClient.tsx
- components/budgets/BudgetsPageClient.tsx

## External Docs Fetched
None. No new external library integration is required.

## Components
- Navigation — reduce sidebar to Dashboard, Transações, Importação, Configurações.
- Settings Hub — add /settings entry page with cards for Contas, Categorias, Tags/Marcadores, Orçamento e metas.
- Settings Routes — create nested routes under /settings for auxiliary screens.
- Legacy Redirects — preserve old URLs with Next.js redirects.
- Internal Links — update account/category/tag list links to new /settings paths.

## Constraints
- Keep changes incremental and validate after the batch.
- Preserve domain entities; this task changes information architecture, not data model.
- Follow shadcn/ui design tokens and existing Card/Button patterns.
- Do not implement inline category/tag creation yet unless explicitly approved as a later phase.
- Avoid conflicting with active .tmp/tasks/ui-scalability work.

## Exit Criteria
- [ ] Sidebar shows only Dashboard, Transações, Importação, Configurações.
- [ ] /settings hub exists with clear cards and actions.
- [ ] /settings/accounts, /settings/categories, /settings/tags, /settings/budgets render existing pages.
- [ ] Existing create/edit flows exist under /settings for accounts/categories/tags.
- [ ] Legacy routes redirect to new settings/import routes.
- [ ] Internal list links point to /settings paths.
- [ ] Validation commands have been run and failures reported before any fix.
