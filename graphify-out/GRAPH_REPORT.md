# Graph Report - personalFinance  (2026-06-30)

## Corpus Check
- 259 files · ~87,635 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1956 nodes · 4975 edges · 93 communities (87 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3fa2a774`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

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
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 75|Community 75]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 79|Community 79]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 83|Community 83]]
- [[_COMMUNITY_Community 84|Community 84]]
- [[_COMMUNITY_Community 85|Community 85]]
- [[_COMMUNITY_Community 86|Community 86]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 118 edges
2. `requireAuth()` - 53 edges
3. `unauthorizedResponse()` - 52 edges
4. `formatCurrency()` - 43 edges
5. `Button()` - 36 edges
6. `Account` - 33 edges
7. `requireServerUser()` - 33 edges
8. `Transaction` - 32 edges
9. `getAllCategories()` - 29 edges
10. `getAllAccounts()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Home()` --calls--> `getCreditCardBills()`  [INFERRED]
  app/page.tsx → lib/db/credit-card-bills.ts
- `EditTagPage()` --calls--> `getTagById()`  [EXTRACTED]
  app/tags/[id]/edit/page.tsx → lib/db/data-access.ts
- `GET()` --calls--> `getCreditCardBillWithTransactions()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/db/credit-card-bills.ts
- `GET()` --calls--> `getObligationById()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/db/obligations.ts
- `GET()` --calls--> `deriveObligationState()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/finance/obligations.ts

## Communities (93 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (55): AccountListClient(), AccountsPage(), SettingsAccountsPage(), Home(), LoginForm(), getSafeNextPath(), RegisterForm(), buildLoginRedirect() (+47 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (49): POST(), toMonthlyBudget(), toSavingsGoal(), toSavingsGoalContribution(), toTag(), toTransaction(), AccountValidationError, blockBalanceUpdate() (+41 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (43): BRL_FORMATTER, COMPACT_BRL_FORMATTER, DECIMAL_FORMATTER, decimalToCents(), normalizeMoneyInput(), parseBRLToCents(), result, appendRow() (+35 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (44): accounts, categories, financialMetrics, portfolioSummary, recentTransactions, tags, accounts, categories (+36 more)

### Community 4 - "Community 4"
Cohesion: 0.04
Nodes (45): 10. Contrato do parser, 11. Tratamento de senha, 12. Validações, 13. Critérios de aceite, 14. Riscos, 15. Fases de implementação, 16. Perguntas em aberto, 17. Recomendação de produto (+37 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (26): BudgetCategoryTable(), DashboardHeader(), BreakdownCardProps, BudgetImpactData, CashflowData, DashboardViewProps, initialFilters, isInMonth() (+18 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (35): assertExtractedTextLength(), assertPdfPageCount(), assertPdfSize(), configurePdfjsForServer(), createPasswordError(), decodeBase64Pdf(), destroyLoadingTask(), ExtractedPdfText (+27 more)

### Community 7 - "Community 7"
Cohesion: 0.1
Nodes (36): toAccount(), addMonths(), buildImportGroupKey(), buildInstallmentPlanRecord(), buildInstallmentTransactionRecord(), buildReconciledInstallmentTransactionPatch(), CardPurchaseInput, createBillId() (+28 more)

### Community 8 - "Community 8"
Cohesion: 0.1
Nodes (26): BudgetPieChart(), CategoryRemainingChart(), compactCurrency(), BudgetPieChartCard(), CategoryRemainingChartCard(), compactCurrency(), MonthlyCashflowChart(), EmptyChartState() (+18 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (23): centsToDecimal(), SavingsGoalForm(), SavingsGoalFormData, centsToDecimal(), ContributionInput(), SavingsGoalsSection(), SavingsGoalsSectionProps, statusConfig (+15 more)

### Community 10 - "Community 10"
Cohesion: 0.13
Nodes (23): BudgetImpactSummary, BudgetPlanWithImpact, BudgetsPageClientProps, contextContent, monthLabels, SavingsGoalFormProps, CategoryForm(), CategoryFormProps (+15 more)

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (19): GET(), POST(), AuthError, requireAuth(), unauthorizedResponse(), POST(), GET(), POST() (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (33): billRef, billTotal, booleanTransaction, budgetMonth, cardTransaction1, cardTransaction2, cashflow, consumptionMonth (+25 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (33): addMonths(), AggregationOptions, buildBreakdownItem(), buildChangeHelperText(), calculateCategorySpendingBreakdown(), calculateDashboardAggregations(), calculateFinancialMetrics(), calculatePercentChange() (+25 more)

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (27): EditAccountClient(), toCategory(), createAccount(), deleteAccount(), deleteCategory(), deleteSavingsGoal(), deleteTag(), deleteTransaction() (+19 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (30): august, budgets, july, DbAccount, DbCategory, DbCreditCardBill, DbMonthlyBudget, DbObligation (+22 more)

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (28): SummaryCard(), SummaryCard(), MetricCard(), FinancialMetricCard(), FinancialMetricCardProps, trendClasses, formatCompactPercent(), formatCurrency() (+20 more)

### Community 17 - "Community 17"
Cohesion: 0.1
Nodes (24): countByKinds(), formatOptionalCurrency(), getBalanceStatusLabel(), getInvoiceSummary(), getMoneyTone(), getPeriodLabel(), PreviewStep(), PreviewStepProps (+16 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (28): ContextFilter, contextOptions, DashboardFilters(), DashboardFiltersProps, DashboardFilterValues, defaultValues, FilterOption, PeriodFilter (+20 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (21): AuthResponse, LoginFieldErrors, LoginFormProps, AuthResponse, RegisterFieldErrors, RegisterFormProps, MetricCardProps, settingsItems (+13 more)

### Community 20 - "Community 20"
Cohesion: 0.12
Nodes (24): BudgetContextView(), BudgetSummaryCards(), BudgetSummaryCardsProps, buildCategoryBudgetRow(), buildIncomeBudgetRow(), calculateProgress(), calculateRemaining(), calculateTotalPlannedIncome() (+16 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (27): applyDatabaseEncryption(), closeDatabaseConnection(), createDatabase(), createPostgresClient(), Database, db, DB_PATH, DOCKER_ONLY_HOSTS (+19 more)

### Community 22 - "Community 22"
Cohesion: 0.08
Nodes (23): account, actions, { cleanup, dbPath }, { cleanup, ready }, createAccountLog, logs, sessionCookie, sqlite (+15 more)

### Community 23 - "Community 23"
Cohesion: 0.08
Nodes (7): CHART_COLORS, isCreditCardTransaction(), MONTH_FORMATTER, PlannedVsActualPoint, shouldUseTransactionDirectly(), UsePlannedVsActualInput, CreditCardBill

### Community 24 - "Community 24"
Cohesion: 0.15
Nodes (21): BudgetUsageStatus, CreditCardBillDetail(), CreditCardBillDetailProps, formatShortDate(), statusLabels, statusVariants, BudgetCategoryTableProps, BudgetStatusBadge() (+13 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (18): AccountOptionCard(), DocumentOptionCard(), FileStep(), FileUploadStep(), FileUploadStepProps, getAccountTypeLabel(), getCanGoNext(), getFileAccept() (+10 more)

### Community 26 - "Community 26"
Cohesion: 0.07
Nodes (24): accountDocumentSchema, balanceInCentsSchema, bankNameSchema, categoryNameSchema, columnMappingSchema, ConfirmRequest, fileNameSchema, fileTypeSchema (+16 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (27): 10. Entidades prioritárias, 11. Riscos e mitigação, 12. Métricas de sucesso, 13. Referências internas, 1. Objetivo, 2. Problema, 3. Escopo, 4. Fora de escopo (+19 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (21): buildConfirmImportRequest(), ConfirmImportRequestInput, request, BalanceResult, ConfirmStep(), ConfirmStepProps, getBalanceStatusLabel(), BalancePreview (+13 more)

### Community 29 - "Community 29"
Cohesion: 0.12
Nodes (24): checkRateLimit(), getRateLimitKey(), pruneExpiredEntries(), RateLimitConfig, RateLimitEntry, RateLimitResult, rateLimitStore, resetRateLimitStore() (+16 more)

### Community 30 - "Community 30"
Cohesion: 0.09
Nodes (17): IncomeBudgetRow, centsToDecimal(), IncomeBudgetTable(), IncomeBudgetTableProps, MoneyInput(), statusConfig, BudgetIncomeBudget, BudgetIncomeRecurrence (+9 more)

### Community 31 - "Community 31"
Cohesion: 0.11
Nodes (19): metadata, montserrat, oxaniumHeading, RootLayout(), AuthUser, AppShell(), PUBLIC_AUTH_PATHS, AppSidebar() (+11 more)

### Community 32 - "Community 32"
Cohesion: 0.13
Nodes (21): assertOfx(), decodeEntities(), DOCUMENT_TYPE, getAccountName(), getTagBlocks(), getTagValue(), normalizeDescription(), OfxParserError (+13 more)

### Community 33 - "Community 33"
Cohesion: 0.13
Nodes (12): AccountDrawer(), AccountForm(), AccountFormProps, EditAccountClientProps, NewAccountClient(), NewCategoryClient(), useFinancialContext(), apiFetch() (+4 more)

### Community 34 - "Community 34"
Cohesion: 0.16
Nodes (21): createSession(), getExpiresAt(), nowIso(), setSessionCookie(), createUser(), getUserByEmail(), getUserById(), normalizeEmail() (+13 more)

### Community 35 - "Community 35"
Cohesion: 0.1
Nodes (22): GET(), parseBudgetParams(), parseCategoryBudgetBody(), POST(), BudgetMonthParamsInput, budgetMonthParamsSchema, BudgetRecurrenceInput, budgetRecurrenceSchema (+14 more)

### Community 36 - "Community 36"
Cohesion: 0.2
Nodes (23): ensureUncategorizedCategory(), getImportedTransactionsBySource(), getContextAccount(), resolveImportDocumentSelection(), enrichRows(), buildPdfParseDiagnostic(), buildStatementMetadata(), getBalanceDifference() (+15 more)

### Community 37 - "Community 37"
Cohesion: 0.14
Nodes (21): navigationItems, Sidebar(), SidebarContent(), SidebarContext, SidebarContextProps, SidebarFooter(), SidebarGroup(), SidebarGroupContent() (+13 more)

### Community 38 - "Community 38"
Cohesion: 0.16
Nodes (21): classifyNubankStatementPeriod(), getConfirmedNubankStatementPeriods(), getTransactionIdsForInstallmentPlans(), BalanceUpdateResult, billableInvoiceKinds, buildSkippedBalanceResult(), confirmCreditCardInvoiceImport(), confirmImport() (+13 more)

### Community 39 - "Community 39"
Cohesion: 0.13
Nodes (17): InlineCategorySelect(), TagFormProps, EditTransactionClientProps, NewTransactionClientProps, TransactionForm(), TransactionFormProps, Category, Tag (+9 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (16): useLogout(), getInitials(), UserMenu(), UserMenuProps, DropdownMenu(), DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuGroup() (+8 more)

### Community 41 - "Community 41"
Cohesion: 0.12
Nodes (18): cn(), DrawerOverlay(), ScrollArea(), ScrollBar(), SelectGroup(), SelectLabel(), SelectScrollDownButton(), SelectScrollUpButton() (+10 more)

### Community 42 - "Community 42"
Cohesion: 0.13
Nodes (17): { cleanup }, csrfCookie, payload, request, sessionCookie, isMutationMethod(), AUTH_RATE_LIMITS, config (+9 more)

### Community 43 - "Community 43"
Cohesion: 0.16
Nodes (19): POST(), toCreditCardBill(), createCreditCardBill(), createId(), CreditCardBillWithTransactions, getCreditCardBillById(), getCreditCardBillWithTransactions(), groupTransactionTags() (+11 more)

### Community 44 - "Community 44"
Cohesion: 0.15
Nodes (20): addDays(), addMonths(), calculateBillPeriod(), clampDayForMonth(), createUtcDate(), CreditCardAccount, CreditCardBillDraft, CreditCardBillPaymentPatch (+12 more)

### Community 45 - "Community 45"
Cohesion: 0.13
Nodes (12): EditSettingsTagPage(), EditTagPage(), EditTagClient(), EditTagClientProps, NewTagClient(), TagForm(), colorSchema, CreateTagInput (+4 more)

### Community 46 - "Community 46"
Cohesion: 0.14
Nodes (19): toObligation(), createId(), createObligation(), getMonthRange(), getObligationById(), nowIso(), updateObligation(), obligations (+11 more)

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (12): AccountDrawerProps, accountTypeOptions, ObligationsPageClientProps, statusLabels, statusVariants, typeLabels, Drawer(), DrawerContent() (+4 more)

### Community 48 - "Community 48"
Cohesion: 0.15
Nodes (13): CategoryContextView(), CategoryListClientProps, contextContent, countByKind(), getContextCategories(), kindContent, kindLabels, CategoryKind (+5 more)

### Community 49 - "Community 49"
Cohesion: 0.14
Nodes (17): cancelObligation(), createObligationForTransaction(), getDateKey(), getDaysBetween(), getObligationTypeForTransaction(), markObligationPaid(), ObligationCancellationPatch, ObligationDraft (+9 more)

### Community 50 - "Community 50"
Cohesion: 0.14
Nodes (10): PdfParseDiagnostic, PdfParseDiagnosticSheet(), PdfParseDiagnosticSheetProps, Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader() (+2 more)

### Community 51 - "Community 51"
Cohesion: 0.11
Nodes (17): 1. Visual Theme & Atmosphere, 2. Color System, 3. Typography, 4. Components & Patterns, 5. Spacing & Layout, 6. Financial Semantics, 6. Motion & Interaction, 7. Accessibility (+9 more)

### Community 52 - "Community 52"
Cohesion: 0.18
Nodes (17): applyAuthBaseMigration(), assertNoNullUserIds(), assignLegacyRows(), columnExists(), createAdminUser(), DB_PATH, ensureUserIdColumn(), getBackupPath() (+9 more)

### Community 53 - "Community 53"
Cohesion: 0.25
Nodes (14): clearSessionCookie(), decodeSessionId(), deleteSession(), destroySession(), getCurrentUser(), getJwtSecret(), getSessionCookieValue(), isSessionExpired() (+6 more)

### Community 54 - "Community 54"
Cohesion: 0.13
Nodes (14): CloseCreditCardBillInput, closeCreditCardBillSchema, CreateCreditCardBillInput, createCreditCardBillSchema, CreditCardBillFiltersInput, creditCardBillFiltersSchema, creditCardBillStatusSchema, dateStringSchema (+6 more)

### Community 55 - "Community 55"
Cohesion: 0.15
Nodes (13): CsvRow, parseCsv(), parseCsvLine(), content, differentAccountReason, differentInstallmentReason, duplicateReason, existingTransactions (+5 more)

### Community 56 - "Community 56"
Cohesion: 0.14
Nodes (13): accountNameSchema, createAccountSchema, creditCardDaySchema, currencySchema, institutionSchema, moneyInCentsSchema, textualIdSchema, UpdateAccountInput (+5 more)

### Community 57 - "Community 57"
Cohesion: 0.2
Nodes (13): BudgetImpactDirection, BudgetImpactInput, BudgetImpactItem, BudgetImpactMonth, BudgetImpactSource, BudgetImpactTransaction, getBudgetImpactMonthForTransaction(), getCreditCardBillImpactDate() (+5 more)

### Community 58 - "Community 58"
Cohesion: 0.26
Nodes (13): isInBudgetMonth(), isInPeriod(), BillPeriod, calculateBillPeriod(), getBillReference(), getMonthKey(), isDateInMonth(), isPastDue() (+5 more)

### Community 59 - "Community 59"
Cohesion: 0.22
Nodes (11): DashboardView(), buildBudgetPieData(), buildCategoryRemainingData(), useIsMobile(), useDashboardData(), UseDashboardDataInput, usePlannedVsActual(), sumAccountBalances() (+3 more)

### Community 60 - "Community 60"
Cohesion: 0.22
Nodes (9): FinancialContext, FinancialContextProvider(), FinancialContextSwitch(), FinancialContextValue, getStoredContext(), isFinanceContext(), isFinanceContext(), resolveStoredFinanceContext() (+1 more)

### Community 61 - "Community 61"
Cohesion: 0.16
Nodes (10): AccountCard(), AccountListClientProps, AccountsContextView(), accountTypeLabels, contextContent, contextTitle, normalAccountTypes, sumBalances() (+2 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (13): categoryNameSchema, installmentSchema, isoDateStringSchema, moneyInCentsSchema, optionalIsoDateStringSchema, payerSchema, recurrenceSchema, reimbursementSchema (+5 more)

### Community 63 - "Community 63"
Cohesion: 0.23
Nodes (12): getCreditCardBills(), getBudgetImpactByMonth(), getCashflowByMonth(), getTransactionsByConsumptionPeriod(), getObligations(), getBudgetImpactItems(), getProjectedCashflow(), getRealizedCashflow() (+4 more)

### Community 64 - "Community 64"
Cohesion: 0.33
Nodes (12): classifyNubankRowKind(), extractInstallment(), getImportInstallmentLabel(), isNubankFeeDescription(), isNubankRefundDescription(), mapGenericCsv(), mapInterCsv(), mapNubankCsv() (+4 more)

### Community 65 - "Community 65"
Cohesion: 0.18
Nodes (9): CashflowDirection, CashflowInput, CashflowItem, CashflowSource, CashflowSummary, getBillPaymentDate(), ImmediateTransaction, toDirectionFromTransactionType() (+1 more)

### Community 66 - "Community 66"
Cohesion: 0.23
Nodes (12): DB_PATH, dryRun, getColumnType(), getMigrationTarget(), getTimestamp(), hasMigrationTables(), isAlreadyMigrated(), MIGRATION_PATH (+4 more)

### Community 67 - "Community 67"
Cohesion: 0.21
Nodes (8): categoryKeywords, matchCategory(), matchTags(), tagKeywords, EnrichRowsOptions, getDuplicateReason(), getImportReviewMessage(), normalizeImportedDescription()

### Community 68 - "Community 68"
Cohesion: 0.21
Nodes (6): DashboardView, TransactionListClientProps, viewLabels, HoverCard(), HoverCardContent(), HoverCardTrigger()

### Community 69 - "Community 69"
Cohesion: 0.17
Nodes (10): categoryBudgetSchema, savingsGoalSchema, confirmRequestSchema, parseRequestSchema, account, baseBudget, baseRow, baseTransaction (+2 more)

### Community 70 - "Community 70"
Cohesion: 0.18
Nodes (11): Banco de dados, code:mermaid (---), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), Diagramas da Plataforma, Fluxo de importação CSV (+3 more)

### Community 71 - "Community 71"
Cohesion: 0.25
Nodes (6): ImportDocumentSelection, ImportDocumentSelectionError, ResolveImportDocumentSelectionInput, statementAccountTypes, accounts, result

### Community 72 - "Community 72"
Cohesion: 0.36
Nodes (8): assertOptions(), buildBatchPredicate(), CandidateBatch, getDatabaseUrl(), getSingleValue(), main(), Options, parseArgs()

### Community 73 - "Community 73"
Cohesion: 0.36
Nodes (8): AppEnv, envSchema, formatEnvError(), getAuthSecret(), getAuthSessionDays(), getDatabaseUrl(), getEnv(), isProduction()

### Community 74 - "Community 74"
Cohesion: 0.44
Nodes (8): createCsrfToken(), encoder, getCsrfTokenFromRequest(), hasValidCsrfToken(), importCsrfKey(), isSameString(), toBytes(), toHex()

### Community 75 - "Community 75"
Cohesion: 0.22
Nodes (8): Apply, code:bash (bash scripts/pg-backup.sh), code:bash (DATABASE_URL="postgresql://..." node --experimental-strip-ty), code:bash (DATABASE_URL="postgresql://..." node --experimental-strip-ty), Dry-run, Reimport, Repair bad Nubank invoice import, Safety

### Community 76 - "Community 76"
Cohesion: 0.25
Nodes (7): bill, billWithConfirmedPurchase, billWithProjectedInstallment, obligations, paidBill, result, transactions

### Community 77 - "Community 77"
Cohesion: 0.38
Nodes (6): createSavingsGoal(), getAllSavingsGoals(), isFinanceContext(), GET(), POST(), financeContextSchema

### Community 79 - "Community 79"
Cohesion: 0.33
Nodes (5): DocumentInitParameters, PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, PDFTextContent

### Community 80 - "Community 80"
Cohesion: 0.33
Nodes (5): julyBill, obligations, result, transaction, transactions

### Community 81 - "Community 81"
Cohesion: 0.4
Nodes (3): CONTENT_SECURITY_POLICY, nextConfig, SECURITY_HEADERS

## Knowledge Gaps
- **625 isolated node(s):** `config`, `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS`, `AUTH_RATE_LIMITS`, `config` (+620 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 41` to `Community 68`, `Community 37`, `Community 8`, `Community 9`, `Community 10`, `Community 40`, `Community 47`, `Community 48`, `Community 17`, `Community 50`, `Community 19`, `Community 24`, `Community 25`, `Community 31`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Why does `Account` connect `Community 59` to `Community 1`, `Community 3`, `Community 5`, `Community 10`, `Community 13`, `Community 15`, `Community 17`, `Community 23`, `Community 24`, `Community 25`, `Community 28`, `Community 33`, `Community 36`, `Community 38`, `Community 39`, `Community 44`, `Community 47`, `Community 57`, `Community 61`, `Community 67`, `Community 68`, `Community 71`, `Community 78`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `Transaction` connect `Community 59` to `Community 0`, `Community 1`, `Community 3`, `Community 5`, `Community 10`, `Community 13`, `Community 15`, `Community 16`, `Community 18`, `Community 20`, `Community 23`, `Community 24`, `Community 28`, `Community 39`, `Community 43`, `Community 44`, `Community 49`, `Community 55`, `Community 57`, `Community 65`, `Community 67`, `Community 68`, `Community 78`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `config`, `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS` to the rest of the system?**
  _625 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._