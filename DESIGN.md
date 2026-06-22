<design-context>
---
version: beta
name: shadcn-finance-preset-b5s46GReIU
description: "A modern personal finance dashboard built on shadcn/ui with warm neutral surfaces, restrained green actions, compact radius, and high data readability. The interface should feel clean, trustworthy, and operational: white or warm dark backgrounds, subtle borders, card-based financial summaries, scannable tables, and semantic tokens instead of hardcoded colors. Green is reserved for primary actions, active navigation, positive financial states, and key confirmations."

preset:
  command: "npx shadcn@latest apply --preset b5s46GReIU"
  library: "shadcn/ui"
  radius: "0.45rem"

tokens:
  light:
    background: "oklch(1 0 0)"
    foreground: "oklch(0.153 0.006 107.1)"
    card: "oklch(1 0 0)"
    primary: "oklch(0.527 0.154 150.069)"
    primary-foreground: "oklch(0.982 0.018 155.826)"
    secondary: "oklch(0.967 0.001 286.375)"
    muted: "oklch(0.966 0.005 106.5)"
    accent: "oklch(0.966 0.005 106.5)"
    destructive: "oklch(0.577 0.245 27.325)"
    border: "oklch(0.93 0.007 106.5)"
    ring: "oklch(0.737 0.021 106.9)"
  dark:
    background: "oklch(0.153 0.006 107.1)"
    foreground: "oklch(0.988 0.003 106.5)"
    card: "oklch(0.228 0.013 107.4)"
    primary: "oklch(0.448 0.119 151.328)"
    muted: "oklch(0.286 0.016 107.4)"
    destructive: "oklch(0.704 0.191 22.216)"
    border: "oklch(1 0 0 / 10%)"

typography:
  page-title: "text-2xl font-semibold tracking-tight"
  section-title: "text-lg font-semibold"
  body: "text-sm text-foreground"
  muted: "text-sm text-muted-foreground"
  label: "text-sm font-medium"
  money: "font-semibold tabular-nums"

spacing:
  page: "p-6"
  sections: "space-y-6"
  grid-gap: "gap-4 or gap-6"
  card-content: "space-y-4"

components:
  actions: [Button, DropdownMenu, Dialog, Sheet, Tabs]
  data: [Card, Table, Badge, Separator, Skeleton]
  forms: [Form, Input, Select, Checkbox, Switch, Textarea]
---

## Rationale

**shadcn/ui as the source of truth** — Prefer preset components and semantic CSS variables over custom visual primitives. This keeps the product consistent, easy to theme, and aligned with the installed component system.

**Trustworthy finance dashboard** — Personal finance UI must prioritize clarity over decoration: compact cards, readable tables, muted supporting text, and clear action hierarchy.

**Green as restrained confidence** — Primary green means main action, active state, positive movement, or successful confirmation. Avoid turning every financial element green; use it where attention or positive meaning matters.

## 1. Visual Theme & Atmosphere

The application should look like a modern finance operations dashboard: calm, structured, and precise. Use `bg-background`, `bg-card`, `border-border`, `text-foreground`, and `text-muted-foreground` as the default visual vocabulary. The light theme is clean and white with warm neutral dividers; the dark theme is warm graphite, never pure black.

## 2. Color System

- **Primary green**: main CTA, active navigation, positive status, success highlights.
- **Background/card**: page shell, cards, panels, dialogs, and table containers.
- **Muted/accent**: filters, hover states, subtle grouped areas, empty states.
- **Destructive**: deletion, validation failures, dangerous actions, critical overspending.
- **Charts**: use `--chart-1` through `--chart-5`; never hardcode chart colors.

Use Tailwind semantic classes (`bg-primary`, `text-primary`, `bg-card`, `border-border`) instead of raw colors like `text-green-600`, `bg-white`, or `border-gray-200`.

## 3. Typography

Financial values should be easy to scan and compare. Use `tabular-nums` for money, percentages, balances, and table amount columns. Page titles use `text-2xl font-semibold tracking-tight`; section titles use `text-lg font-semibold`; helper text uses `text-sm text-muted-foreground`.

## 4. Components & Patterns

- **Dashboard cards**: `Card` with concise titles, muted labels, and prominent tabular financial values.
- **Tables**: `Table` with subtle headers, row hover, right-aligned amounts, and badges for status/category.
- **Forms**: shadcn `Form` components with visible labels, validation messages, and clear submit actions.
- **Navigation**: use sidebar tokens for app navigation; active item uses `sidebar-primary` or `primary` styling.
- **Dialogs/sheets**: use `Dialog` for focused confirmation and `Sheet` for contextual side workflows.

Example card pattern:

```tsx
<Card>
  <CardHeader className="pb-2">
    <CardTitle className="text-sm font-medium text-muted-foreground">
      Saldo atual
    </CardTitle>
  </CardHeader>
  <CardContent>
    <div className="text-2xl font-semibold tabular-nums">R$ 8.420,00</div>
  </CardContent>
</Card>
```

## 5. Spacing & Layout

Use a dashboard shell with sidebar, optional top header, and a main content area. Default page spacing is `p-6 space-y-6`. Use `gap-4` for dense dashboard grids and `gap-6` for larger sections. Prefer restrained radius (`rounded-md`, `rounded-lg`) matching `--radius: 0.45rem`; avoid excessive `rounded-2xl` except for intentionally soft containers.

Recommended page shell:

```tsx
<div className="min-h-screen bg-background text-foreground">
  <AppSidebar />
  <main className="p-6 space-y-6">
    <PageHeader />
    <DashboardCards />
    <TransactionsTable />
  </main>
</div>
```

## 6. Financial Semantics

- **Revenue/gain**: use `text-primary`, plus sign, and tabular numbers.
- **Common expense**: use `text-foreground` with minus sign; do not overuse red for every expense.
- **Risk/alert expense**: use `text-destructive` plus explicit label or icon.
- **Empty state**: use dashed border, centered copy, and one primary action.

Do not rely on color alone. Pair financial direction with `+`, `-`, labels, icons, or badges.

## 7. Accessibility

- Minimum interactive target: 44×44px.
- Focus states must remain visible through `ring`/`ring-offset` tokens.
- All color-coded values need non-color indicators.
- Respect `prefers-reduced-motion` for chart animations, number ticks, and transitions.
- Forms must include visible labels and explicit error messages.

## 8. What To Avoid

- Hardcoded colors when semantic tokens exist.
- Custom buttons/cards/tables duplicating shadcn/ui.
- Heavy shadows, neon greens, strong gradients, or excessive saturation.
- Pure-black dark mode surfaces.
- Oversized border radius that conflicts with the preset.
- Hiding form instructions only inside placeholders.

</design-context>

Use the design system above for all UI you generate.
