# Graph Report - personalFinance  (2026-06-30)

## Corpus Check
- 259 files · ~87,635 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1956 nodes · 4975 edges · 99 communities (94 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3128ea25`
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
- [[_COMMUNITY_Community 87|Community 87]]
- [[_COMMUNITY_Community 88|Community 88]]
- [[_COMMUNITY_Community 89|Community 89]]
- [[_COMMUNITY_Community 90|Community 90]]
- [[_COMMUNITY_Community 91|Community 91]]
- [[_COMMUNITY_Community 92|Community 92]]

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
- `PATCH()` --calls--> `updateCreditCardBill()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/db/credit-card-bills.ts

## Communities (99 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (55): AccountListClient(), AccountsPage(), SettingsAccountsPage(), Home(), LoginForm(), getSafeNextPath(), RegisterForm(), buildLoginRedirect() (+47 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (43): BRL_FORMATTER, COMPACT_BRL_FORMATTER, DECIMAL_FORMATTER, decimalToCents(), normalizeMoneyInput(), parseBRLToCents(), result, appendRow() (+35 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (31): BudgetCategoryTable(), BudgetPieChart(), CategoryRemainingChart(), BudgetPieChartCard(), CategoryRemainingChartCard(), MonthlyCashflowChart(), DashboardHeader(), BreakdownCardProps (+23 more)

### Community 3 - "Community 3"
Cohesion: 0.04
Nodes (45): 10. Contrato do parser, 11. Tratamento de senha, 12. Validações, 13. Critérios de aceite, 14. Riscos, 15. Fases de implementação, 16. Perguntas em aberto, 17. Recomendação de produto (+37 more)

### Community 4 - "Community 4"
Cohesion: 0.14
Nodes (25): GET(), POST(), AuthError, requireAuth(), unauthorizedResponse(), POST(), GET(), POST() (+17 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (38): RootLayout(), navigationItems, cn(), DrawerOverlay(), SelectGroup(), SelectLabel(), SelectScrollDownButton(), SelectScrollUpButton() (+30 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (35): assertExtractedTextLength(), assertPdfPageCount(), assertPdfSize(), configurePdfjsForServer(), createPasswordError(), decodeBase64Pdf(), destroyLoadingTask(), ExtractedPdfText (+27 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (32): accounts, categories, financialMetrics, portfolioSummary, recentTransactions, tags, closeDatabaseConnection(), db (+24 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (23): centsToDecimal(), SavingsGoalForm(), SavingsGoalFormData, SavingsGoalFormProps, centsToDecimal(), ContributionInput(), SavingsGoalsSection(), SavingsGoalsSectionProps (+15 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (26): countByKinds(), formatOptionalCurrency(), getBalanceStatusLabel(), getInvoiceSummary(), getMoneyTone(), getPeriodLabel(), PreviewStep(), PreviewStepProps (+18 more)

### Community 10 - "Community 10"
Cohesion: 0.07
Nodes (30): AccountCard(), AccountListClientProps, AccountsContextView(), accountTypeLabels, contextContent, contextTitle, normalAccountTypes, sumBalances() (+22 more)

### Community 11 - "Community 11"
Cohesion: 0.06
Nodes (33): billRef, billTotal, booleanTransaction, budgetMonth, cardTransaction1, cardTransaction2, cashflow, consumptionMonth (+25 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (33): addMonths(), AggregationOptions, buildBreakdownItem(), buildChangeHelperText(), calculateCategorySpendingBreakdown(), calculateDashboardAggregations(), calculateFinancialMetrics(), calculatePercentChange() (+25 more)

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (31): POST(), POST(), toMonthlyBudget(), toSavingsGoal(), toSavingsGoalContribution(), copyPreviousMonthBudget(), createAccount(), createCategory() (+23 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (21): compactCurrency(), compactCurrency(), EmptyChartState(), ChartDataPoint, compactCurrency(), MonthlyCashflowChart(), normalizeData(), formatCompactCentsToBRL() (+13 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (28): ContextFilter, contextOptions, DashboardFilters(), DashboardFiltersProps, DashboardFilterValues, defaultValues, FilterOption, PeriodFilter (+20 more)

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (21): AuthResponse, LoginFieldErrors, LoginFormProps, AuthResponse, RegisterFieldErrors, RegisterFormProps, MetricCardProps, settingsItems (+13 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (30): toAccount(), toCreditCardBill(), addMonths(), buildImportGroupKey(), buildInstallmentPlanRecord(), buildInstallmentTransactionRecord(), buildReconciledInstallmentTransactionPatch(), CardPurchaseInput (+22 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (27): GET(), getCreditCardBills(), blockBalanceUpdate(), classifyStatementPeriod(), ConfirmedNubankStatementPeriod, CreateAccountData, CreateCategoryData, CreateImportBatchData (+19 more)

### Community 19 - "Community 19"
Cohesion: 0.13
Nodes (19): AccountDrawer(), AccountForm(), AccountFormProps, EditAccountClientProps, NewAccountClient(), useFinancialContext(), apiFetch(), getCookieValue() (+11 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (20): BudgetImpactSummary, BudgetPlanWithImpact, BudgetsPageClientProps, contextContent, monthLabels, CategoryContextView(), CategoryListClientProps, contextContent (+12 more)

### Community 21 - "Community 21"
Cohesion: 0.08
Nodes (23): account, actions, { cleanup, dbPath }, { cleanup, ready }, createAccountLog, logs, sessionCookie, sqlite (+15 more)

### Community 22 - "Community 22"
Cohesion: 0.15
Nodes (21): BudgetUsageStatus, CreditCardBillDetail(), CreditCardBillDetailProps, formatShortDate(), statusLabels, statusVariants, BudgetCategoryTableProps, BudgetStatusBadge() (+13 more)

### Community 23 - "Community 23"
Cohesion: 0.09
Nodes (18): AccountOptionCard(), DocumentOptionCard(), FileStep(), FileUploadStep(), FileUploadStepProps, getAccountTypeLabel(), getCanGoNext(), getFileAccept() (+10 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (24): accountDocumentSchema, balanceInCentsSchema, bankNameSchema, categoryNameSchema, columnMappingSchema, ConfirmRequest, fileNameSchema, fileTypeSchema (+16 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (27): 10. Entidades prioritárias, 11. Riscos e mitigação, 12. Métricas de sucesso, 13. Referências internas, 1. Objetivo, 2. Problema, 3. Escopo, 4. Fora de escopo (+19 more)

### Community 26 - "Community 26"
Cohesion: 0.08
Nodes (25): DbAccount, DbCategory, DbCreditCardBill, DbMonthlyBudget, DbObligation, DbSavingsGoal, DbSavingsGoalContribution, DbTag (+17 more)

### Community 27 - "Community 27"
Cohesion: 0.12
Nodes (20): buildConfirmImportRequest(), ConfirmImportRequestInput, request, BalanceResult, ConfirmStep(), ConfirmStepProps, getBalanceStatusLabel(), BalancePreview (+12 more)

### Community 28 - "Community 28"
Cohesion: 0.13
Nodes (21): assertOfx(), decodeEntities(), DOCUMENT_TYPE, getAccountName(), getTagBlocks(), getTagValue(), normalizeDescription(), OfxParserError (+13 more)

### Community 29 - "Community 29"
Cohesion: 0.12
Nodes (19): buildCategoryBudgetRow(), buildIncomeBudgetRow(), calculateProgress(), calculateRemaining(), CategoryBudgetRow, CategoryBudgetSource, getBudgetStatus(), getIsoMonthIndex() (+11 more)

### Community 30 - "Community 30"
Cohesion: 0.09
Nodes (4): CHART_COLORS, isCreditCardTransaction(), MONTH_FORMATTER, shouldUseTransactionDirectly()

### Community 31 - "Community 31"
Cohesion: 0.13
Nodes (23): applyDatabaseEncryption(), createDatabase(), createPostgresClient(), Database, DB_PATH, DOCKER_ONLY_HOSTS, escapePragmaString(), getCipherVersion() (+15 more)

### Community 32 - "Community 32"
Cohesion: 0.21
Nodes (22): ensureUncategorizedCategory(), getImportedTransactionsBySource(), resolveImportDocumentSelection(), enrichRows(), buildPdfParseDiagnostic(), buildStatementMetadata(), getBalanceDifference(), getDiagnosticMatches() (+14 more)

### Community 33 - "Community 33"
Cohesion: 0.16
Nodes (21): classifyNubankStatementPeriod(), getConfirmedNubankStatementPeriods(), getTransactionIdsForInstallmentPlans(), BalanceUpdateResult, billableInvoiceKinds, buildSkippedBalanceResult(), confirmCreditCardInvoiceImport(), confirmImport() (+13 more)

### Community 34 - "Community 34"
Cohesion: 0.13
Nodes (17): useLogout(), getInitials(), UserMenu(), UserMenuProps, AuthUser, DropdownMenu(), DropdownMenuCheckboxItem(), DropdownMenuContent() (+9 more)

### Community 35 - "Community 35"
Cohesion: 0.19
Nodes (15): CategoryForm(), CategoryFormProps, EditCategoryClientProps, CreditCardBillsPageClientProps, statusLabels, statusVariants, DashboardHeaderProps, monthLabels (+7 more)

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (17): { cleanup }, csrfCookie, payload, request, sessionCookie, getRateLimitKey(), AUTH_RATE_LIMITS, config (+9 more)

### Community 37 - "Community 37"
Cohesion: 0.18
Nodes (18): setSessionCookie(), createUser(), getUserByEmail(), getUserById(), normalizeEmail(), toAuthUser(), DbUser, getRequestMetadata() (+10 more)

### Community 38 - "Community 38"
Cohesion: 0.15
Nodes (20): addDays(), addMonths(), calculateBillPeriod(), clampDayForMonth(), createUtcDate(), CreditCardAccount, CreditCardBillDraft, CreditCardBillPaymentPatch (+12 more)

### Community 39 - "Community 39"
Cohesion: 0.13
Nodes (12): EditSettingsTagPage(), EditTagPage(), EditTagClient(), EditTagClientProps, NewTagClient(), TagForm(), colorSchema, CreateTagInput (+4 more)

### Community 40 - "Community 40"
Cohesion: 0.14
Nodes (19): toObligation(), createId(), createObligation(), getMonthRange(), getObligationById(), nowIso(), updateObligation(), obligations (+11 more)

### Community 41 - "Community 41"
Cohesion: 0.11
Nodes (18): POST(), BudgetMonthParamsInput, budgetMonthParamsSchema, BudgetRecurrenceInput, budgetRecurrenceSchema, CategoryBudgetInput, isoDateStringSchema, moneyInCentsSchema (+10 more)

### Community 42 - "Community 42"
Cohesion: 0.11
Nodes (13): BudgetIncomeBudget, BudgetIncomeRecurrence, BudgetPlanCategory, BudgetPlanIncomeSource, BudgetPlanResult, CopyMonthResult, ProjectedIncomeBudget, buildMonthlyCashflowSeries() (+5 more)

### Community 43 - "Community 43"
Cohesion: 0.21
Nodes (17): clearSessionCookie(), createSession(), decodeSessionId(), deleteSession(), destroySession(), getCurrentUser(), getExpiresAt(), getJwtSecret() (+9 more)

### Community 44 - "Community 44"
Cohesion: 0.11
Nodes (17): billReference, cardAccount, { cleanup, ready }, content, createStatementFixture(), enrichedRows, getDocumentImpl, olderMetadata (+9 more)

### Community 45 - "Community 45"
Cohesion: 0.18
Nodes (12): AccountDrawerProps, accountTypeOptions, ObligationsPageClientProps, statusLabels, statusVariants, typeLabels, Drawer(), DrawerContent() (+4 more)

### Community 46 - "Community 46"
Cohesion: 0.14
Nodes (17): cancelObligation(), createObligationForTransaction(), getDateKey(), getDaysBetween(), getObligationTypeForTransaction(), markObligationPaid(), ObligationCancellationPatch, ObligationDraft (+9 more)

### Community 47 - "Community 47"
Cohesion: 0.17
Nodes (14): DashboardView(), buildBudgetPieData(), buildCategoryRemainingData(), PlannedVsActualPoint, useIsMobile(), useDashboardData(), UseDashboardDataInput, usePlannedVsActual() (+6 more)

### Community 48 - "Community 48"
Cohesion: 0.14
Nodes (10): PdfParseDiagnostic, PdfParseDiagnosticSheet(), PdfParseDiagnosticSheetProps, Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader() (+2 more)

### Community 49 - "Community 49"
Cohesion: 0.11
Nodes (17): 1. Visual Theme & Atmosphere, 2. Color System, 3. Typography, 4. Components & Patterns, 5. Spacing & Layout, 6. Financial Semantics, 6. Motion & Interaction, 7. Accessibility (+9 more)

### Community 50 - "Community 50"
Cohesion: 0.18
Nodes (17): applyAuthBaseMigration(), assertNoNullUserIds(), assignLegacyRows(), columnExists(), createAdminUser(), DB_PATH, ensureUserIdColumn(), getBackupPath() (+9 more)

### Community 51 - "Community 51"
Cohesion: 0.21
Nodes (15): toTag(), toTransaction(), deleteAccount(), deleteCategory(), deleteSavingsGoal(), deleteTag(), deleteTransaction(), getTagById() (+7 more)

### Community 52 - "Community 52"
Cohesion: 0.14
Nodes (14): CloseCreditCardBillInput, closeCreditCardBillSchema, CreateCreditCardBillInput, createCreditCardBillSchema, CreditCardBillFiltersInput, creditCardBillFiltersSchema, creditCardBillStatusSchema, dateStringSchema (+6 more)

### Community 53 - "Community 53"
Cohesion: 0.15
Nodes (9): NewCategoryClient(), categoryNameSchema, colorSchema, createCategorySchema, iconSchema, textualIdSchema, UpdateCategoryInput, updateCategorySchema (+1 more)

### Community 54 - "Community 54"
Cohesion: 0.21
Nodes (15): POST(), createCreditCardBill(), createId(), CreditCardBillWithTransactions, getCreditCardBillById(), getCreditCardBillWithTransactions(), groupTransactionTags(), nowIso() (+7 more)

### Community 55 - "Community 55"
Cohesion: 0.15
Nodes (13): CsvRow, parseCsv(), parseCsvLine(), content, differentAccountReason, differentInstallmentReason, duplicateReason, existingTransactions (+5 more)

### Community 56 - "Community 56"
Cohesion: 0.17
Nodes (8): DeleteConfirmDialog(), DeleteConfirmDialogProps, DashboardView, TransactionListClientProps, viewLabels, HoverCard(), HoverCardContent(), HoverCardTrigger()

### Community 57 - "Community 57"
Cohesion: 0.22
Nodes (12): metadata, montserrat, oxaniumHeading, AppShell(), PUBLIC_AUTH_PATHS, AppSidebar(), ThemeToggle(), SidebarInset() (+4 more)

### Community 58 - "Community 58"
Cohesion: 0.14
Nodes (13): accountNameSchema, createAccountSchema, creditCardDaySchema, currencySchema, institutionSchema, moneyInCentsSchema, textualIdSchema, UpdateAccountInput (+5 more)

### Community 59 - "Community 59"
Cohesion: 0.2
Nodes (13): BudgetImpactDirection, BudgetImpactInput, BudgetImpactItem, BudgetImpactMonth, BudgetImpactSource, BudgetImpactTransaction, getBudgetImpactMonthForTransaction(), getCreditCardBillImpactDate() (+5 more)

### Community 60 - "Community 60"
Cohesion: 0.26
Nodes (13): isInBudgetMonth(), isInPeriod(), BillPeriod, calculateBillPeriod(), getBillReference(), getMonthKey(), isDateInMonth(), isPastDue() (+5 more)

### Community 61 - "Community 61"
Cohesion: 0.15
Nodes (7): IncomeBudgetRow, centsToDecimal(), IncomeBudgetTable(), IncomeBudgetTableProps, MoneyInput(), statusConfig, Recurrence

### Community 62 - "Community 62"
Cohesion: 0.22
Nodes (9): FinancialContext, FinancialContextProvider(), FinancialContextSwitch(), FinancialContextValue, getStoredContext(), isFinanceContext(), isFinanceContext(), resolveStoredFinanceContext() (+1 more)

### Community 63 - "Community 63"
Cohesion: 0.19
Nodes (12): checkRateLimit(), pruneExpiredEntries(), RateLimitConfig, RateLimitEntry, RateLimitResult, rateLimitStore, resetRateLimitStore(), afterWindow (+4 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (13): categoryNameSchema, installmentSchema, isoDateStringSchema, moneyInCentsSchema, optionalIsoDateStringSchema, payerSchema, recurrenceSchema, reimbursementSchema (+5 more)

### Community 65 - "Community 65"
Cohesion: 0.33
Nodes (12): classifyNubankRowKind(), extractInstallment(), getImportInstallmentLabel(), isNubankFeeDescription(), isNubankRefundDescription(), mapGenericCsv(), mapInterCsv(), mapNubankCsv() (+4 more)

### Community 66 - "Community 66"
Cohesion: 0.23
Nodes (12): isMutationMethod(), AUTH_RATE_LIMITS, config, forbiddenApiResponse(), getClientAddress(), isPublicPath(), isStaticAsset(), middleware() (+4 more)

### Community 67 - "Community 67"
Cohesion: 0.18
Nodes (9): CashflowDirection, CashflowInput, CashflowItem, CashflowSource, CashflowSummary, getBillPaymentDate(), ImmediateTransaction, toDirectionFromTransactionType() (+1 more)

### Community 68 - "Community 68"
Cohesion: 0.23
Nodes (12): DB_PATH, dryRun, getColumnType(), getMigrationTarget(), getTimestamp(), hasMigrationTables(), isAlreadyMigrated(), MIGRATION_PATH (+4 more)

### Community 69 - "Community 69"
Cohesion: 0.23
Nodes (10): EditAccountClient(), getAccountById(), getTransactionsByConsumptionPeriod(), updateAccount(), updateAccountBalance(), validatePaymentAccountLink(), EditAccountPage(), GET() (+2 more)

### Community 70 - "Community 70"
Cohesion: 0.21
Nodes (8): categoryKeywords, matchCategory(), matchTags(), tagKeywords, EnrichRowsOptions, getDuplicateReason(), normalizeImportedDescription(), ParsedRow

### Community 71 - "Community 71"
Cohesion: 0.17
Nodes (10): categoryBudgetSchema, savingsGoalSchema, confirmRequestSchema, parseRequestSchema, account, baseBudget, baseRow, baseTransaction (+2 more)

### Community 72 - "Community 72"
Cohesion: 0.18
Nodes (11): Banco de dados, code:mermaid (---), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), Diagramas da Plataforma, Fluxo de importação CSV (+3 more)

### Community 73 - "Community 73"
Cohesion: 0.25
Nodes (9): GET(), parseBudgetParams(), parseCategoryBudgetBody(), toCategory(), getBudgetImpactByMonth(), getCategoryById(), EditCategoryPage(), getBudgetImpactItems() (+1 more)

### Community 74 - "Community 74"
Cohesion: 0.2
Nodes (8): getContextAccount(), ImportDocumentSelection, ImportDocumentSelectionError, ResolveImportDocumentSelectionInput, statementAccountTypes, accounts, result, ImportDocumentMode

### Community 75 - "Community 75"
Cohesion: 0.36
Nodes (9): BudgetContextView(), BudgetSummaryCards(), BudgetSummaryCardsProps, calculateTotalPlannedIncome(), calculateTotalPlannedSavings(), calculateTotalPlannedSpending(), calculateUnallocated(), buildPlannedVsActualSeries() (+1 more)

### Community 76 - "Community 76"
Cohesion: 0.2
Nodes (9): account, bill, dates, installmentNumbers, plan, planInput, references, result (+1 more)

### Community 77 - "Community 77"
Cohesion: 0.28
Nodes (6): getTransactionMetadataBadges(), TransactionItem(), TransactionItemProps, EmptyFilteredStateProps, TransactionList(), TransactionListProps

### Community 78 - "Community 78"
Cohesion: 0.36
Nodes (8): assertOptions(), buildBatchPredicate(), CandidateBatch, getDatabaseUrl(), getSingleValue(), main(), Options, parseArgs()

### Community 79 - "Community 79"
Cohesion: 0.44
Nodes (8): createCsrfToken(), encoder, getCsrfTokenFromRequest(), hasValidCsrfToken(), importCsrfKey(), isSameString(), toBytes(), toHex()

### Community 80 - "Community 80"
Cohesion: 0.36
Nodes (8): AppEnv, envSchema, formatEnvError(), getAuthSecret(), getAuthSessionDays(), getDatabaseUrl(), getEnv(), isProduction()

### Community 81 - "Community 81"
Cohesion: 0.22
Nodes (8): Apply, code:bash (bash scripts/pg-backup.sh), code:bash (DATABASE_URL="postgresql://..." node --experimental-strip-ty), code:bash (DATABASE_URL="postgresql://..." node --experimental-strip-ty), Dry-run, Reimport, Repair bad Nubank invoice import, Safety

### Community 82 - "Community 82"
Cohesion: 0.32
Nodes (4): applyTheme(), notifyThemeChange(), Theme, updateTheme()

### Community 83 - "Community 83"
Cohesion: 0.25
Nodes (7): bill, billWithConfirmedPurchase, billWithProjectedInstallment, obligations, paidBill, result, transactions

### Community 84 - "Community 84"
Cohesion: 0.33
Nodes (5): DocumentInitParameters, PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, PDFTextContent

### Community 85 - "Community 85"
Cohesion: 0.33
Nodes (3): ScrollArea(), ScrollBar(), Separator()

### Community 86 - "Community 86"
Cohesion: 0.33
Nodes (5): julyBill, obligations, result, transaction, transactions

### Community 87 - "Community 87"
Cohesion: 0.4
Nodes (3): CONTENT_SECURITY_POLICY, nextConfig, SECURITY_HEADERS

## Knowledge Gaps
- **625 isolated node(s):** `config`, `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS`, `AUTH_RATE_LIMITS`, `config` (+620 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 5` to `Community 34`, `Community 35`, `Community 8`, `Community 9`, `Community 45`, `Community 14`, `Community 16`, `Community 48`, `Community 20`, `Community 85`, `Community 22`, `Community 23`, `Community 56`, `Community 57`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Why does `Account` connect `Community 47` to `Community 2`, `Community 7`, `Community 9`, `Community 10`, `Community 12`, `Community 13`, `Community 18`, `Community 19`, `Community 22`, `Community 23`, `Community 26`, `Community 27`, `Community 30`, `Community 32`, `Community 33`, `Community 35`, `Community 38`, `Community 42`, `Community 45`, `Community 56`, `Community 59`, `Community 70`, `Community 74`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `Transaction` connect `Community 47` to `Community 0`, `Community 2`, `Community 7`, `Community 10`, `Community 12`, `Community 15`, `Community 18`, `Community 19`, `Community 22`, `Community 26`, `Community 27`, `Community 29`, `Community 30`, `Community 35`, `Community 38`, `Community 42`, `Community 46`, `Community 54`, `Community 55`, `Community 56`, `Community 59`, `Community 67`, `Community 70`, `Community 77`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `config`, `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS` to the rest of the system?**
  _625 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._