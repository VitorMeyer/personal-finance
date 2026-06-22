# Graph Report - personalFinance  (2026-06-22)

## Corpus Check
- 184 files · ~46,444 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1110 nodes · 2951 edges · 44 communities (40 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 112 edges
2. `requireAuth()` - 36 edges
3. `unauthorizedResponse()` - 35 edges
4. `Button()` - 30 edges
5. `formatCurrency()` - 28 edges
6. `requireServerUser()` - 27 edges
7. `Category` - 24 edges
8. `getAllCategories()` - 23 edges
9. `apiFetch()` - 21 edges
10. `logDataMutation()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `EditTagPage()` --calls--> `getTagById()`  [EXTRACTED]
  app/tags/[id]/edit/page.tsx → lib/db/data-access.ts
- `EditAccountPage()` --calls--> `getAccountById()`  [EXTRACTED]
  app/accounts/[id]/edit/page.tsx → lib/db/data-access.ts
- `EditCategoryPage()` --calls--> `getCategoryById()`  [EXTRACTED]
  app/categories/[id]/edit/page.tsx → lib/db/data-access.ts
- `SheetOverlay()` --calls--> `cn()`  [EXTRACTED]
  components/ui/sheet.tsx → lib/utils.ts
- `SheetFooter()` --calls--> `cn()`  [EXTRACTED]
  components/ui/sheet.tsx → lib/utils.ts

## Communities (44 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (97): GET(), POST(), AuthError, requireAuth(), unauthorizedResponse(), GET(), parseBudgetParams(), POST() (+89 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (59): AccountCard(), AccountListClientProps, AccountsContextView(), accountTypeLabels, contextContent, normalAccountTypes, sumBalances(), AuthResponse (+51 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (51): AccountListClient(), AccountsPage(), SettingsAccountsPage(), RootLayout(), Home(), LoginForm(), getSafeNextPath(), RegisterForm() (+43 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (44): BudgetsPageClientProps, contextContent, monthLabels, SummaryCard(), IncomeBudgetTable(), centsToDecimal(), SavingsGoalForm(), SavingsGoalFormData (+36 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (39): SummaryCard(), BreakdownCardProps, DashboardViewProps, initialFilters, isInMonth(), MetricCard(), MetricCardProps, monthLabels (+31 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (32): BudgetPieChartCard(), CategoryRemainingChartCard(), compactCurrency(), MonthlyCashflowChart(), BRL_FORMATTER, centsToDecimal(), COMPACT_BRL_FORMATTER, DECIMAL_FORMATTER (+24 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (36): CsvRow, parseCsv(), parseCsvLine(), categoryKeywords, matchCategory(), matchTags(), tagKeywords, enrichRows() (+28 more)

### Community 7 - "Community 7"
Cohesion: 0.06
Nodes (27): EditAccountClient(), EditAccountClientProps, NewAccountClient(), EditAccountPage(), EditSettingsAccountPage(), CreateAccountInput, createAccountSchema, moneyInCentsSchema (+19 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (29): BudgetPlanCategory, BudgetPlanIncomeSource, CopyMonthResult, DbAccount, DbCategory, DbMonthlyBudget, DbSavingsGoal, DbSavingsGoalContribution (+21 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (33): addMonths(), AggregationOptions, buildBreakdownItem(), buildChangeHelperText(), calculateCategorySpendingBreakdown(), calculateDashboardAggregations(), calculateFinancialMetrics(), calculatePercentChange() (+25 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (27): ContextFilter, contextOptions, DashboardFilters(), DashboardFiltersProps, DashboardFilterValues, defaultValues, FilterOption, PeriodFilter (+19 more)

### Community 11 - "Community 11"
Cohesion: 0.1
Nodes (26): navigationItems, useIsMobile(), Sidebar(), SidebarContent(), SidebarContext, SidebarContextProps, SidebarFooter(), SidebarGroup() (+18 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (17): centsToDecimal(), IncomeBudgetTableProps, MoneyInput(), statusConfig, ImportBatch, ImportHistoryProps, sourceLabels, TransactionListClientProps (+9 more)

### Community 13 - "Community 13"
Cohesion: 0.16
Nodes (23): createSession(), isSessionExpired(), nowIso(), setSessionCookie(), validateSession(), createUser(), getUserByEmail(), getUserById() (+15 more)

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (15): getPeriodLabel(), PreviewStep(), PreviewStepProps, InlineCategorySelect(), MoneyInputProps, TagPicker(), TagPickerProps, Badge() (+7 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (21): clearSessionCookie(), decodeSessionId(), deleteSession(), destroySession(), getCurrentUser(), getExpiresAt(), getJwtSecret(), getSessionCookieValue() (+13 more)

### Community 16 - "Community 16"
Cohesion: 0.1
Nodes (13): centsToDecimal(), ContributionInput(), SavingsGoalsSectionProps, statusConfig, centsToDecimal(), MoneyInput(), SpendingBudgetTableProps, statusConfig (+5 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (21): applyDatabaseEncryption(), createDatabase(), createPostgresClient(), Database, DB_PATH, DOCKER_ONLY_HOSTS, escapePragmaString(), getCipherVersion() (+13 more)

### Community 18 - "Community 18"
Cohesion: 0.13
Nodes (17): useLogout(), getInitials(), UserMenu(), UserMenuProps, AuthUser, DropdownMenu(), DropdownMenuCheckboxItem(), DropdownMenuContent() (+9 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (18): BudgetContextView(), BudgetSummaryCards(), BudgetSummaryCardsProps, BudgetUsageStatus, buildCategoryBudgetRow(), buildIncomeBudgetRow(), calculateProgress(), calculateRemaining() (+10 more)

### Community 20 - "Community 20"
Cohesion: 0.14
Nodes (14): cn(), Drawer(), DrawerContent(), DrawerDescription(), DrawerFooter(), DrawerHeader(), DrawerOverlay(), DrawerTitle() (+6 more)

### Community 21 - "Community 21"
Cohesion: 0.13
Nodes (17): closeDatabaseConnection(), accounts, categories, DbAuditLog, DbSession, importBatches, monthlyBudgets, NewDbAuditLog (+9 more)

### Community 22 - "Community 22"
Cohesion: 0.16
Nodes (10): EditTagPage(), EditTagClient(), EditTagClientProps, NewTagClient(), TagForm(), TagFormProps, CreateTagInput, createTagSchema (+2 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (17): 1. Visual Theme & Atmosphere, 2. Color System, 3. Typography, 4. Components & Patterns, 5. Spacing & Layout, 6. Financial Semantics, 6. Motion & Interaction, 7. Accessibility (+9 more)

### Community 24 - "Community 24"
Cohesion: 0.18
Nodes (17): applyAuthBaseMigration(), assertNoNullUserIds(), assignLegacyRows(), columnExists(), createAdminUser(), DB_PATH, ensureUserIdColumn(), getBackupPath() (+9 more)

### Community 25 - "Community 25"
Cohesion: 0.18
Nodes (14): metadata, montserrat, oxaniumHeading, AppShell(), PUBLIC_AUTH_PATHS, AppSidebar(), ThemeToggle(), SidebarInset() (+6 more)

### Community 26 - "Community 26"
Cohesion: 0.15
Nodes (14): { cleanup }, { cleanup, ready }, row, user, assertSafeTestDatabaseUrl(), AuthTestEnv, CREATE_TABLE_STATEMENTS, createClient() (+6 more)

### Community 27 - "Community 27"
Cohesion: 0.18
Nodes (13): checkRateLimit(), getRateLimitKey(), pruneExpiredEntries(), RateLimitConfig, RateLimitEntry, RateLimitResult, rateLimitStore, resetRateLimitStore() (+5 more)

### Community 28 - "Community 28"
Cohesion: 0.23
Nodes (12): isMutationMethod(), AUTH_RATE_LIMITS, config, forbiddenApiResponse(), getClientAddress(), isPublicPath(), isStaticAsset(), middleware() (+4 more)

### Community 29 - "Community 29"
Cohesion: 0.23
Nodes (12): DB_PATH, dryRun, getColumnType(), getMigrationTarget(), getTimestamp(), hasMigrationTables(), isAlreadyMigrated(), MIGRATION_PATH (+4 more)

### Community 30 - "Community 30"
Cohesion: 0.18
Nodes (8): account, actions, { cleanup, dbPath }, { cleanup, ready }, createAccountLog, logs, sessionCookie, sqlite

### Community 31 - "Community 31"
Cohesion: 0.2
Nodes (9): Banco de dados, code:mermaid (---), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), Diagramas da Plataforma, Fluxo de importação CSV, Fluxo de orçamento mensal (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.44
Nodes (8): createCsrfToken(), encoder, getCsrfTokenFromRequest(), hasValidCsrfToken(), importCsrfKey(), isSameString(), toBytes(), toHex()

### Community 33 - "Community 33"
Cohesion: 0.22
Nodes (5): { cleanup }, csrfCookie, payload, request, sessionCookie

### Community 34 - "Community 34"
Cohesion: 0.32
Nodes (4): applyTheme(), notifyThemeChange(), Theme, updateTheme()

### Community 35 - "Community 35"
Cohesion: 0.33
Nodes (6): AccountForm(), AccountFormProps, useFinancialContext(), DashboardView(), MoneyInput(), TransactionListClient()

### Community 36 - "Community 36"
Cohesion: 0.29
Nodes (5): db, auditLogs, AuditAction, AuditContext, nowIso()

### Community 37 - "Community 37"
Cohesion: 0.4
Nodes (3): CONTENT_SECURITY_POLICY, nextConfig, SECURITY_HEADERS

## Knowledge Gaps
- **268 isolated node(s):** `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS`, `AUTH_RATE_LIMITS`, `config`, `config` (+263 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 20` to `Community 1`, `Community 2`, `Community 3`, `Community 35`, `Community 5`, `Community 11`, `Community 12`, `Community 14`, `Community 18`, `Community 25`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Why does `Button()` connect `Community 14` to `Community 1`, `Community 34`, `Community 3`, `Community 4`, `Community 35`, `Community 8`, `Community 11`, `Community 12`, `Community 16`, `Community 18`, `Community 20`, `Community 22`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Why does `Category` connect `Community 8` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 9`, `Community 12`, `Community 14`, `Community 16`, `Community 19`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **What connects `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS`, `AUTH_RATE_LIMITS` to the rest of the system?**
  _268 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._