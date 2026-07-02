# Graph Report - personalFinance  (2026-07-02)

## Corpus Check
- 264 files · ~97,433 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2087 nodes · 5167 edges · 97 communities (92 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `706857f5`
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

## God Nodes (most connected - your core abstractions)
1. `cn()` - 118 edges
2. `requireAuth()` - 55 edges
3. `unauthorizedResponse()` - 52 edges
4. `formatCurrency()` - 48 edges
5. `Button()` - 36 edges
6. `Account` - 33 edges
7. `requireServerUser()` - 33 edges
8. `Transaction` - 32 edges
9. `getAllCategories()` - 29 edges
10. `Card()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Home()` --calls--> `getCreditCardBills()`  [INFERRED]
  app/page.tsx → lib/db/credit-card-bills.ts
- `EditAccountPage()` --calls--> `getAccountById()`  [EXTRACTED]
  app/accounts/[id]/edit/page.tsx → lib/db/data-access.ts
- `GET()` --calls--> `getCreditCardBillWithTransactions()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/db/credit-card-bills.ts
- `GET()` --calls--> `getObligationById()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/db/obligations.ts
- `GET()` --calls--> `deriveObligationState()`  [INFERRED]
  app/api/categories/[id]/route.ts → lib/finance/obligations.ts

## Communities (97 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (43): BudgetUsageStatus, centsToDecimal(), IncomeBudgetTable(), IncomeBudgetTableProps, MobileIncomeBudgetCard(), MoneyInput(), statusConfig, centsToDecimal() (+35 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (44): SummaryCard(), MobileSpendingBudgetCard(), BudgetCategoryTable(), BudgetPieChart(), CategoryRemainingChart(), DashboardHeader(), BreakdownCardProps, BudgetImpactData (+36 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (38): AccountDrawerProps, accountTypeOptions, AccountCard(), AccountListClientProps, AccountsContextView(), accountTypeLabels, contextContent, contextTitle (+30 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (33): compactCurrency(), BudgetPieChartCard(), CategoryRemainingChartCard(), compactCurrency(), MonthlyCashflowChart(), EmptyChartState(), MetricCardProps, ChartDataPoint (+25 more)

### Community 4 - "Community 4"
Cohesion: 0.1
Nodes (46): toMonthlyBudget(), toSavingsGoalContribution(), blockBalanceUpdate(), classifyStatementPeriod(), ConfirmedNubankStatementPeriod, copyPreviousMonthBudget(), createAccount(), CreateAccountData (+38 more)

### Community 5 - "Community 5"
Cohesion: 0.04
Nodes (45): 10. Contrato do parser, 11. Tratamento de senha, 12. Validações, 13. Critérios de aceite, 14. Riscos, 15. Fases de implementação, 16. Perguntas em aberto, 17. Recomendação de produto (+37 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (40): InsightCardProps, insightToneClass, TransactionInsightCardsProps, addMonths(), AggregationOptions, buildBreakdownItem(), buildChangeHelperText(), calculateCategorySpendingBreakdown() (+32 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (38): normalizeMoneyInput(), parseBRLToCents(), appendRow(), assertNubankStatement(), collectRemainderRows(), DOCUMENT_TYPE, EXPENSE_TOKENS, extractBalances() (+30 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (27): AuthResponse, LoginFieldErrors, LoginFormProps, AuthResponse, RegisterFieldErrors, RegisterFormProps, NewCategoryClient(), BalanceLine() (+19 more)

### Community 9 - "Community 9"
Cohesion: 0.16
Nodes (23): GET(), POST(), AuthError, requireAuth(), unauthorizedResponse(), POST(), GET(), POST() (+15 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (35): assertExtractedTextLength(), assertPdfPageCount(), assertPdfSize(), configurePdfjsForServer(), createPasswordError(), decodeBase64Pdf(), destroyLoadingTask(), ExtractedPdfText (+27 more)

### Community 11 - "Community 11"
Cohesion: 0.05
Nodes (40): 10. Critérios de aceite globais, 11. Fases de implementação, 12. Métricas de sucesso, 13. Riscos e mitigação, 14. Perguntas em aberto, 15. Referências internas, 1. Objetivo, 2. Problema (+32 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (31): getAccountHandler(), toSavingsGoal(), toTag(), toTransaction(), AccountValidationError, CategoryValidationError, deleteAccount(), deleteCategory() (+23 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (33): buildConfirmImportRequest(), ConfirmImportRequestInput, request, assertOfx(), decodeEntities(), DOCUMENT_TYPE, getAccountName(), getTagBlocks() (+25 more)

### Community 14 - "Community 14"
Cohesion: 0.11
Nodes (29): BudgetImpactSummary, BudgetPlanWithImpact, BudgetsPageClientProps, contextContent, monthLabels, SpendingBudgetTable(), CategoryForm(), CategoryFormProps (+21 more)

### Community 15 - "Community 15"
Cohesion: 0.09
Nodes (28): useLogout(), getInitials(), UserMenu(), UserMenuProps, AuthUser, cn(), AlertAction(), DropdownMenu() (+20 more)

### Community 16 - "Community 16"
Cohesion: 0.06
Nodes (33): billRef, billTotal, booleanTransaction, budgetMonth, cardTransaction1, cardTransaction2, cashflow, consumptionMonth (+25 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (29): accounts, categories, financialMetrics, portfolioSummary, recentTransactions, tags, closeDatabaseConnection(), error (+21 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (28): ContextFilter, contextOptions, DashboardFilters(), DashboardFiltersProps, DashboardFilterValues, defaultValues, FilterOption, PeriodFilter (+20 more)

### Community 19 - "Community 19"
Cohesion: 0.15
Nodes (30): POST(), withDatabaseTransaction(), toAccount(), toCreditCardBill(), addMonths(), buildImportGroupKey(), buildInstallmentTransactionRecord(), buildReconciledInstallmentTransactionPatch() (+22 more)

### Community 20 - "Community 20"
Cohesion: 0.07
Nodes (28): august, budgets, july, DbAccount, DbCategory, DbCreditCardBill, DbMonthlyBudget, DbObligation (+20 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (20): centsToDecimal(), SavingsGoalForm(), SavingsGoalFormData, SavingsGoalFormProps, centsToDecimal(), ContributionInput(), SavingsGoalsSection(), SavingsGoalsSectionProps (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (26): BudgetContextView(), BudgetSummaryCards(), BudgetSummaryCardsProps, SummaryCard(), buildCategoryBudgetRow(), buildIncomeBudgetRow(), calculateProgress(), calculateRemaining() (+18 more)

### Community 23 - "Community 23"
Cohesion: 0.16
Nodes (18): AccountListClient(), AccountsPage(), SettingsAccountsPage(), buildLoginRedirect(), requireServerUser(), SettingsBudgetsPage(), CreditCardBillsPage(), getAllAccounts() (+10 more)

### Community 24 - "Community 24"
Cohesion: 0.11
Nodes (26): navigationItems, Sidebar(), SidebarContent(), SidebarContext, SidebarContextProps, SidebarFooter(), SidebarGroup(), SidebarGroupAction() (+18 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (24): accountDocumentSchema, balanceInCentsSchema, bankNameSchema, categoryNameSchema, columnMappingSchema, ConfirmRequest, fileNameSchema, fileTypeSchema (+16 more)

### Community 26 - "Community 26"
Cohesion: 0.09
Nodes (18): AccountOptionCard(), DocumentOptionCard(), FileStep(), FileUploadStep(), FileUploadStepProps, getAccountTypeLabel(), getCanGoNext(), getFileAccept() (+10 more)

### Community 27 - "Community 27"
Cohesion: 0.1
Nodes (25): assertCreditCardBillLinkOwnership(), createCreditCardBill(), createId(), CreditCardBillOwnershipError, CreditCardBillWithTransactions, getCreditCardBillById(), getCreditCardBillWithTransactions(), groupTransactionTags() (+17 more)

### Community 28 - "Community 28"
Cohesion: 0.07
Nodes (27): 10. Entidades prioritárias, 11. Riscos e mitigação, 12. Métricas de sucesso, 13. Referências internas, 1. Objetivo, 2. Problema, 3. Escopo, 4. Fora de escopo (+19 more)

### Community 29 - "Community 29"
Cohesion: 0.13
Nodes (24): CsvRow, parseCsv(), parseCsvLine(), content, differentAccountReason, differentInstallmentReason, duplicateReason, existingTransactions (+16 more)

### Community 30 - "Community 30"
Cohesion: 0.12
Nodes (24): checkRateLimit(), getRateLimitKey(), pruneExpiredEntries(), RateLimitConfig, RateLimitEntry, RateLimitResult, rateLimitStore, resetRateLimitStore() (+16 more)

### Community 31 - "Community 31"
Cohesion: 0.15
Nodes (23): createSession(), getExpiresAt(), isSessionExpired(), nowIso(), setSessionCookie(), validateSession(), createUser(), getUserByEmail() (+15 more)

### Community 32 - "Community 32"
Cohesion: 0.11
Nodes (16): AccountForm(), AccountFormProps, EditAccountClient(), EditAccountClientProps, NewAccountClient(), EditAccountPage(), EditSettingsAccountPage(), accountNameSchema (+8 more)

### Community 33 - "Community 33"
Cohesion: 0.12
Nodes (18): metadata, montserrat, oxaniumHeading, RootLayout(), AppShell(), PUBLIC_AUTH_PATHS, AppSidebar(), applyTheme() (+10 more)

### Community 34 - "Community 34"
Cohesion: 0.14
Nodes (22): classifyNubankStatementPeriod(), getConfirmedNubankStatementPeriods(), getTransactionIdsForInstallmentPlans(), BalanceUpdateResult, billableInvoiceKinds, buildSkippedBalanceResult(), confirmCreditCardInvoiceImport(), confirmImport() (+14 more)

### Community 35 - "Community 35"
Cohesion: 0.13
Nodes (18): categoryKeywords, matchCategory(), matchTags(), tagKeywords, EnrichRowsOptions, getDuplicateReason(), getImportReviewMessage(), normalizeImportedDescription() (+10 more)

### Community 36 - "Community 36"
Cohesion: 0.09
Nodes (4): CHART_COLORS, isCreditCardTransaction(), MONTH_FORMATTER, shouldUseTransactionDirectly()

### Community 37 - "Community 37"
Cohesion: 0.14
Nodes (21): addDays(), addMonths(), calculateBillPeriod(), clampDayForMonth(), createUtcDate(), CreditCardAccount, CreditCardBillDraft, CreditCardBillPaymentPatch (+13 more)

### Community 38 - "Community 38"
Cohesion: 0.21
Nodes (22): ensureUncategorizedCategory(), getImportedTransactionsBySource(), resolveImportDocumentSelection(), enrichRows(), buildPdfParseDiagnostic(), buildStatementMetadata(), getBalanceDifference(), getDiagnosticMatches() (+14 more)

### Community 39 - "Community 39"
Cohesion: 0.14
Nodes (22): applyDatabaseEncryption(), createDatabase(), createPostgresClient(), Database, DB_PATH, DOCKER_ONLY_HOSTS, escapePragmaString(), getCipherVersion() (+14 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (20): toObligation(), assertObligationLinkOwnership(), createId(), createObligation(), getMonthRange(), getObligationById(), nowIso(), ObligationOwnershipError (+12 more)

### Community 41 - "Community 41"
Cohesion: 0.11
Nodes (18): categoryBudgetSchema, savingsGoalSchema, categoryNameSchema, colorSchema, createCategorySchema, iconSchema, textualIdSchema, UpdateCategoryInput (+10 more)

### Community 42 - "Community 42"
Cohesion: 0.1
Nodes (20): getAllSavingsGoals(), isFinanceContext(), GET(), POST(), BudgetMonthParamsInput, BudgetRecurrenceInput, budgetRecurrenceSchema, CategoryBudgetInput (+12 more)

### Community 43 - "Community 43"
Cohesion: 0.11
Nodes (14): BudgetIncomeBudget, BudgetIncomeRecurrence, BudgetPlanCategory, BudgetPlanIncomeSource, BudgetPlanResult, CopyMonthResult, ProjectedIncomeBudget, buildMonthlyCashflowSeries() (+6 more)

### Community 44 - "Community 44"
Cohesion: 0.14
Nodes (15): ColorPicker(), ColorPickerProps, ColorSwatch, palette, pastelSwatches, categoryIcons, IconEntry, iconMap (+7 more)

### Community 45 - "Community 45"
Cohesion: 0.11
Nodes (18): createAccountSchema, enrichRowSchema, input, result, categoryNameSchema, createTransactionSchema, installmentSchema, isoDateStringSchema (+10 more)

### Community 46 - "Community 46"
Cohesion: 0.15
Nodes (18): GET(), parseBudgetParams(), parseCategoryBudgetBody(), POST(), getCreditCardBills(), getBudgetImpactByMonth(), getCashflowByMonth(), getTransactionsByConsumptionPeriod() (+10 more)

### Community 47 - "Community 47"
Cohesion: 0.17
Nodes (15): AccountDrawer(), BudgetsPageClient(), CategoryListClient(), CategoriesPage(), SettingsCategoriesPage(), useFinancialContext(), getAllCategories(), getAllImportBatches() (+7 more)

### Community 48 - "Community 48"
Cohesion: 0.14
Nodes (17): cancelObligation(), createObligationForTransaction(), getDateKey(), getDaysBetween(), getObligationTypeForTransaction(), markObligationPaid(), ObligationCancellationPatch, ObligationDraft (+9 more)

### Community 49 - "Community 49"
Cohesion: 0.11
Nodes (16): billReference, cardAccount, { cleanup, ready }, content, enrichedRows, getDocumentImpl, olderMetadata, outOfOrderMetadata (+8 more)

### Community 50 - "Community 50"
Cohesion: 0.17
Nodes (10): EditTagClientProps, NewTagClient(), TagForm(), TagFormProps, colorSchema, CreateTagInput, createTagSchema, tagNameSchema (+2 more)

### Community 51 - "Community 51"
Cohesion: 0.14
Nodes (10): PdfParseDiagnostic, PdfParseDiagnosticSheet(), PdfParseDiagnosticSheetProps, Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader() (+2 more)

### Community 52 - "Community 52"
Cohesion: 0.14
Nodes (15): { cleanup }, { cleanup, ready }, row, user, ALTER_TABLE_STATEMENTS, assertSafeTestDatabaseUrl(), AuthTestEnv, CREATE_TABLE_STATEMENTS (+7 more)

### Community 53 - "Community 53"
Cohesion: 0.11
Nodes (17): 1. Visual Theme & Atmosphere, 2. Color System, 3. Typography, 4. Components & Patterns, 5. Spacing & Layout, 6. Financial Semantics, 6. Motion & Interaction, 7. Accessibility (+9 more)

### Community 54 - "Community 54"
Cohesion: 0.18
Nodes (17): applyAuthBaseMigration(), assertNoNullUserIds(), assignLegacyRows(), columnExists(), createAdminUser(), DB_PATH, ensureUserIdColumn(), getBackupPath() (+9 more)

### Community 55 - "Community 55"
Cohesion: 0.16
Nodes (12): Home(), BudgetsPage(), MiniChart(), MiniChartProps, EmptyFilteredStateProps, TransactionList(), TransactionListProps, getBudgetPlanCategories() (+4 more)

### Community 56 - "Community 56"
Cohesion: 0.22
Nodes (14): clearSessionCookie(), decodeSessionId(), deleteSession(), destroySession(), getCurrentUser(), getJwtSecret(), getSessionCookieValue(), SessionTokenPayload (+6 more)

### Community 57 - "Community 57"
Cohesion: 0.18
Nodes (14): BudgetImpactDirection, BudgetImpactInput, BudgetImpactItem, BudgetImpactMonth, BudgetImpactSource, BudgetImpactTransaction, getBudgetImpactMonthForTransaction(), getCreditCardBillImpactDate() (+6 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (15): Auditoria de segurança das rotas API, BLOCK-01 — IDs relacionados em transações não validam ownership, BLOCK-02 — Confirmação de importação confia em linhas enviadas pelo cliente, BLOCK-03 — Categoria aceita `parentId` sem validar ownership, BLOCK-04 — Faturas e obrigações aceitam IDs financeiros relacionados sem validar ownership, BLOCK-05 — Metas aceitam `linkedAccountId` sem validar ownership, Findings bloqueantes, Findings não bloqueantes da Fase 1 (+7 more)

### Community 59 - "Community 59"
Cohesion: 0.21
Nodes (11): countByKinds(), formatOptionalCurrency(), getBalanceStatusLabel(), getInvoiceSummary(), getMoneyTone(), getPeriodLabel(), MobilePreviewCard(), PreviewStep() (+3 more)

### Community 60 - "Community 60"
Cohesion: 0.23
Nodes (11): buildBudgetPieData(), buildCategoryRemainingData(), useIsMobile(), useDashboardData(), UseDashboardDataInput, isInMonth(), toDate(), sumAccountBalances() (+3 more)

### Community 61 - "Community 61"
Cohesion: 0.16
Nodes (10): CashflowDirection, CashflowInput, CashflowItem, CashflowSource, CashflowSummary, getBillPaymentDate(), ImmediateTransaction, isInPeriod() (+2 more)

### Community 62 - "Community 62"
Cohesion: 0.14
Nodes (13): code:bash (DATABASE_URL=${TEST_DATABASE_URL:-postgresql://postgres:post), code:bash (rtk lint), code:bash (NODE_ENV=production POSTGRES_SERVICE=postgres ./scripts/pg-b), code:text (Backup failed: backup encryption is required when NODE_ENV=p), Conclusão, Correções de ownership entregues, Critérios globais do PRD relacionados à Phase 1, Evidências por item da Phase 1 (+5 more)

### Community 63 - "Community 63"
Cohesion: 0.18
Nodes (11): { cleanup }, createCrossUserHarness(), createTestUserSession(), CrossUserHarness, csrfCookie, getCookieValue(), jsonRequest(), payload (+3 more)

### Community 64 - "Community 64"
Cohesion: 0.32
Nodes (11): BillPeriod, calculateBillPeriod(), getBillReference(), getMonthKey(), isDateInMonth(), isPastDue(), MonthReference, result (+3 more)

### Community 65 - "Community 65"
Cohesion: 0.19
Nodes (12): 1. Create env file, 2. Build and start, 3. Check status, 4. Backups, 5. Secret rotation, code:bash (cp .env.production.example .env.production), code:bash (docker network create traefik), code:bash (docker compose --env-file .env.production -f docker-compose.) (+4 more)

### Community 66 - "Community 66"
Cohesion: 0.23
Nodes (8): FinancialContext, FinancialContextProvider(), FinancialContextSwitch(), FinancialContextValue, getStoredContext(), isFinanceContext(), isFinanceContext(), resolveStoredFinanceContext()

### Community 67 - "Community 67"
Cohesion: 0.23
Nodes (12): DB_PATH, dryRun, getColumnType(), getMigrationTarget(), getTimestamp(), hasMigrationTables(), isAlreadyMigrated(), MIGRATION_PATH (+4 more)

### Community 68 - "Community 68"
Cohesion: 0.26
Nodes (9): EditCategoryClient(), EditCategoryClientProps, toCategory(), assertTransactionLinkOwnership(), getCategoryById(), updateCategory(), validateCategoryParentLink(), EditCategoryPage() (+1 more)

### Community 69 - "Community 69"
Cohesion: 0.18
Nodes (11): buildInstallmentPlanRecord(), getInstallmentAmount(), account, bill, dates, installmentNumbers, plan, planInput (+3 more)

### Community 70 - "Community 70"
Cohesion: 0.18
Nodes (11): Banco de dados, code:mermaid (---), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), code:mermaid (flowchart TD), Diagramas da Plataforma, Fluxo de importação CSV (+3 more)

### Community 71 - "Community 71"
Cohesion: 0.26
Nodes (11): AUTH_RATE_LIMITS, config, forbiddenApiResponse(), getClientAddress(), isPublicPath(), isStaticAsset(), proxy(), PUBLIC_API_PATHS (+3 more)

### Community 72 - "Community 72"
Cohesion: 0.18
Nodes (8): account, actions, { cleanup, dbPath }, { cleanup, ready }, createAccountLog, logs, sessionCookie, sqlite

### Community 73 - "Community 73"
Cohesion: 0.31
Nodes (8): LoginForm(), getSafeNextPath(), RegisterForm(), getServerUser(), LoginPage(), LoginPageProps, RegisterPage(), RegisterPageProps

### Community 74 - "Community 74"
Cohesion: 0.22
Nodes (7): getContextAccount(), ImportDocumentSelection, ImportDocumentSelectionError, ResolveImportDocumentSelectionInput, statementAccountTypes, accounts, result

### Community 75 - "Community 75"
Cohesion: 0.2
Nodes (9): 1. Classificação da rota, 2. Autorização e ownership, 3. Validação server-side, 4. Arquivos e importações, 5. Auditoria e logs, 6. UX segura, 7. Testes mínimos, 8. Revisão antes de merge (+1 more)

### Community 76 - "Community 76"
Cohesion: 0.38
Nodes (9): createCsrfToken(), encoder, getCsrfTokenFromRequest(), hasValidCsrfToken(), importCsrfKey(), isMutationMethod(), isSameString(), toBytes() (+1 more)

### Community 77 - "Community 77"
Cohesion: 0.36
Nodes (8): assertOptions(), buildBatchPredicate(), CandidateBatch, getDatabaseUrl(), getSingleValue(), main(), Options, parseArgs()

### Community 78 - "Community 78"
Cohesion: 0.22
Nodes (8): Apply, code:bash (bash scripts/pg-backup.sh), code:bash (DATABASE_URL="postgresql://..." node --experimental-strip-ty), code:bash (DATABASE_URL="postgresql://..." node --experimental-strip-ty), Dry-run, Reimport, Repair bad Nubank invoice import, Safety

### Community 79 - "Community 79"
Cohesion: 0.36
Nodes (8): AppEnv, envSchema, formatEnvError(), getAuthSecret(), getAuthSessionDays(), getDatabaseUrl(), getEnv(), isProduction()

### Community 80 - "Community 80"
Cohesion: 0.25
Nodes (7): bill, billWithConfirmedPurchase, billWithProjectedInstallment, obligations, paidBill, result, transactions

### Community 81 - "Community 81"
Cohesion: 0.29
Nodes (5): db, auditLogs, AuditAction, AuditContext, nowIso()

### Community 82 - "Community 82"
Cohesion: 0.33
Nodes (5): DocumentInitParameters, PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, PDFTextContent

### Community 83 - "Community 83"
Cohesion: 0.33
Nodes (5): julyBill, obligations, result, transaction, transactions

### Community 84 - "Community 84"
Cohesion: 0.33
Nodes (5): DashboardView(), useBudgetPlan(), CashflowData, useCashflowData(), usePlannedVsActual()

### Community 85 - "Community 85"
Cohesion: 0.4
Nodes (3): CONTENT_SECURITY_POLICY, nextConfig, SECURITY_HEADERS

## Knowledge Gaps
- **697 isolated node(s):** `config`, `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS`, `AUTH_RATE_LIMITS`, `config` (+692 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Community 15` to `Community 0`, `Community 33`, `Community 2`, `Community 3`, `Community 8`, `Community 44`, `Community 14`, `Community 51`, `Community 21`, `Community 24`, `Community 26`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Why does `Account` connect `Community 60` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 8`, `Community 14`, `Community 17`, `Community 19`, `Community 20`, `Community 26`, `Community 32`, `Community 34`, `Community 35`, `Community 36`, `Community 37`, `Community 38`, `Community 43`, `Community 57`, `Community 59`, `Community 74`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `Transaction` connect `Community 60` to `Community 0`, `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 8`, `Community 14`, `Community 17`, `Community 18`, `Community 20`, `Community 22`, `Community 27`, `Community 29`, `Community 35`, `Community 36`, `Community 37`, `Community 43`, `Community 48`, `Community 55`, `Community 57`, `Community 61`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **What connects `config`, `PUBLIC_PAGE_PATHS`, `PUBLIC_API_PATHS` to the rest of the system?**
  _697 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._