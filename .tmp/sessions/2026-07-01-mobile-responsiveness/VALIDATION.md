# Mobile Responsiveness Validation

## Scope

Validated by static responsive inspection plus project lint/build. Browser viewport screenshot pass was not run in this session.

## Breakpoint Notes

### 375px
- Header brand hidden; sidebar trigger, context switch, theme toggle, and user menu remain visible.
- Base Button/Input/Select/Tabs/Dropdown controls use 44px-class touch targets on mobile.
- Transactions, income budgets, spending budgets, obligations, import preview, and bill-detail purchases use mobile cards instead of primary wide tables.
- Import wizard progress/footer and filters/actions stack on mobile.
- Account/category/tag cards use `min-w-0`, `truncate`, `break-words`, `shrink-0`, or full-width actions where needed.

### 768px
- Desktop/table layouts activate at `md+` where implemented.
- Cards/grids move from single-column mobile to tablet grids where existing design intended.

### 1024px
- Dashboard/card grids and desktop tables preserved.
- Compact `md+` control density preserved for base UI primitives.

### 1440px
- Wide card grids (`xl:grid-cols-*`) and desktop data tables remain unchanged.

## Commands

- `rtk lint` — passed: 0 errors, 13 existing warnings.
- `rtk npm run build` — passed.

## Known Notes

- Existing lint warnings remain outside this responsiveness task.
- Actual browser visual screenshot testing at 375/768/1024/1440 is still recommended before release.
