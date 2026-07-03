import { boolean, index, integer, pgTable, text, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    usersEmailIdx: uniqueIndex("users_email_idx").on(table.email),
  }),
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenJti: text("token_jti").notNull(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
    revokedAt: text("revoked_at"),
  },
  (table) => ({
    sessionsTokenJtiIdx: uniqueIndex("sessions_token_jti_idx").on(table.tokenJti),
    sessionsUserIdIdx: index("sessions_user_id_idx").on(table.userId),
    sessionsExpiresAtIdx: index("sessions_expires_at_idx").on(table.expiresAt),
  }),
);

export type DbUser = typeof users.$inferSelect;
export type NewDbUser = typeof users.$inferInsert;
export type DbSession = typeof sessions.$inferSelect;
export type NewDbSession = typeof sessions.$inferInsert;

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id"),
    action: text("action").notNull(),
    resourceType: text("resource_type"),
    resourceId: text("resource_id"),
    details: text("details"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    auditLogsUserCreatedAtIdx: index("audit_logs_user_id_created_at_idx").on(table.userId, table.createdAt),
  }),
);

export type DbAuditLog = typeof auditLogs.$inferSelect;
export type NewDbAuditLog = typeof auditLogs.$inferInsert;

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type", {
      enum: ["checking", "savings", "credit_card", "cash", "investment", "loan", "other"],
    }).notNull(),
    context: text("context", { enum: ["personal", "business"] }).notNull(),
    balance: integer("balance").notNull().default(0),
    currency: text("currency").notNull().default("BRL"),
    institution: text("institution"),
    creditCardOpeningDay: integer("credit_card_opening_day"),
    creditCardDueDay: integer("credit_card_due_day"),
    creditCardPaymentDay: integer("credit_card_payment_day"),
    paymentAccountId: text("payment_account_id").references((): AnyPgColumn => accounts.id, { onDelete: "set null" }),
    creditLimit: integer("credit_limit"),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => ({
    accountsUserContextIdx: index("accounts_user_id_context_idx").on(table.userId, table.context),
  }),
);

export const categories = pgTable(
  "categories",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["income", "expense", "transfer"] }).notNull(),
    context: text("context", { enum: ["personal", "business"] }),
    parentId: text("parent_id"),
    color: text("color"),
    icon: text("icon"),
  },
  (table) => ({
    categoriesUserKindIdx: index("categories_user_id_kind_idx").on(table.userId, table.kind),
  }),
);

export const tags = pgTable(
  "tags",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color"),
  },
  (table) => ({
    tagsUserNameIdx: index("tags_user_id_name_idx").on(table.userId, table.name),
  }),
);

export const creditCardBills = pgTable(
  "credit_card_bills",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    referenceYear: integer("reference_year").notNull(),
    referenceMonth: integer("reference_month").notNull(),
    openingDate: text("opening_date").notNull(),
    closingDate: text("closing_date").notNull(),
    dueDate: text("due_date").notNull(),
    expectedPaymentDate: text("expected_payment_date").notNull(),
    paidAt: text("paid_at"),
    status: text("status", { enum: ["open", "closed", "pending", "paid", "canceled"] })
      .notNull()
      .default("open"),
    totalAmount: integer("total_amount").notNull().default(0),
    paymentTransactionId: text("payment_transaction_id"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    creditCardBillsUserAccountReferenceIdx: uniqueIndex("credit_card_bills_user_account_reference_idx").on(
      table.userId,
      table.accountId,
      table.referenceYear,
      table.referenceMonth,
    ),
    creditCardBillsUserPeriodIdx: index("credit_card_bills_user_id_period_idx").on(
      table.userId,
      table.referenceYear,
      table.referenceMonth,
    ),
    creditCardBillsUserStatusDueDateIdx: index("credit_card_bills_user_id_status_due_date_idx").on(
      table.userId,
      table.status,
      table.dueDate,
    ),
  }),
);

export const installmentPlans = pgTable(
  "installment_plans",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    context: text("context", { enum: ["personal", "business"] }).notNull(),
    description: text("description").notNull(),
    purchaseDate: text("purchase_date").notNull(),
    totalAmount: integer("total_amount").notNull(),
    installmentAmount: integer("installment_amount").notNull(),
    installmentCount: integer("installment_count").notNull(),
    firstInstallmentNumber: integer("first_installment_number").notNull().default(1),
    importSource: text("import_source"),
    importGroupKey: text("import_group_key"),
    status: text("status", { enum: ["active", "partial", "completed", "canceled"] })
      .notNull()
      .default("active"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    installmentPlansUserStatusIdx: index("installment_plans_user_id_status_idx").on(table.userId, table.status),
    installmentPlansUserImportGroupKeyIdx: index("installment_plans_user_id_import_group_key_idx").on(
      table.userId,
      table.importGroupKey,
    ),
  }),
);

export type DbInstallmentPlan = typeof installmentPlans.$inferSelect;
export type NewDbInstallmentPlan = typeof installmentPlans.$inferInsert;

export const transactions = pgTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category").notNull(),
    categoryId: text("category_id"),
    amount: integer("amount").notNull(),
    type: text("type", { enum: ["income", "expense"] }).notNull(),
    date: text("date").notNull(),
    context: text("context", { enum: ["personal", "business"] }),
    accountId: text("account_id"),
    importBatchId: text("import_batch_id"),
    importSource: text("import_source"),
    creditCardBillId: text("credit_card_bill_id").references(() => creditCardBills.id, { onDelete: "set null" }),
    installmentPlanId: text("installment_plan_id").references(() => installmentPlans.id, { onDelete: "set null" }),
    installmentNumber: integer("installment_number"),
    installmentCount: integer("installment_count"),
    sourceTransactionId: text("source_transaction_id").references((): AnyPgColumn => transactions.id, {
      onDelete: "set null",
    }),
    projectionStatus: text("projection_status", {
      enum: ["projected", "confirmed", "reconciled", "canceled"],
    }),
    purchaseDate: text("purchase_date"),
    recurrenceJson: text("recurrence_json"),
    installmentJson: text("installment_json"),
    reimbursementJson: text("reimbursement_json"),
  },
  (table) => ({
    transactionsUserDateIdx: index("transactions_user_id_date_idx").on(table.userId, table.date),
    transactionsUserContextDateIdx: index("transactions_user_id_context_date_idx").on(
      table.userId,
      table.context,
      table.date,
    ),
    transactionsCreditCardBillIdx: index("transactions_credit_card_bill_id_idx").on(table.creditCardBillId),
    transactionsUserInstallmentPlanIdx: index("transactions_user_id_installment_plan_id_idx").on(
      table.userId,
      table.installmentPlanId,
    ),
    transactionsUserProjectionStatusIdx: index("transactions_user_id_projection_status_idx").on(
      table.userId,
      table.projectionStatus,
    ),
  }),
);

export const obligations = pgTable(
  "obligations",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    transactionId: text("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
    creditCardBillId: text("credit_card_bill_id").references(() => creditCardBills.id, { onDelete: "set null" }),
    title: text("title").notNull().default("Obrigação"),
    description: text("description"),
    categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
    accountId: text("account_id").references(() => accounts.id, { onDelete: "set null" }),
    context: text("context", { enum: ["personal", "business"] }).notNull().default("personal"),
    type: text("type", { enum: ["payable", "receivable"] }).notNull(),
    status: text("status", { enum: ["pending", "paid", "canceled"] })
      .notNull()
      .default("pending"),
    amount: integer("amount").notNull(),
    dueDate: text("due_date").notNull(),
    paidAt: text("paid_at"),
    recurrenceJson: text("recurrence_json"),
    source: text("source", { enum: ["manual", "transaction", "credit_card_bill", "recurring"] })
      .notNull()
      .default("manual"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    obligationsUserDueDateIdx: index("obligations_user_id_due_date_idx").on(table.userId, table.dueDate),
    obligationsUserStatusDueDateIdx: index("obligations_user_id_status_due_date_idx").on(
      table.userId,
      table.status,
      table.dueDate,
    ),
    obligationsUserContextDueDateIdx: index("obligations_user_id_context_due_date_idx").on(
      table.userId,
      table.context,
      table.dueDate,
    ),
    obligationsUserCategoryDueDateIdx: index("obligations_user_id_category_id_due_date_idx").on(
      table.userId,
      table.categoryId,
      table.dueDate,
    ),
    obligationsUserAccountDueDateIdx: index("obligations_user_id_account_id_due_date_idx").on(
      table.userId,
      table.accountId,
      table.dueDate,
    ),
  }),
);

export const transactionTags = pgTable("transaction_tags", {
  transactionId: text("transaction_id").notNull(),
  tagId: text("tag_id").notNull(),
});

export const importBatches = pgTable(
  "import_batches",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    source: text("source").notNull(),
    rowCount: integer("row_count").notNull(),
    statementMetadataJson: text("statement_metadata_json"),
    importedAt: text("imported_at").notNull(),
  },
  (table) => ({
    importBatchesUserImportedAtIdx: index("import_batches_user_id_imported_at_idx").on(
      table.userId,
      table.importedAt,
    ),
  }),
);

export const monthlyBudgets = pgTable(
  "monthly_budgets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    context: text("context", { enum: ["personal", "business"] }).notNull(),
    year: integer("year").notNull(),
    month: integer("month").notNull(),
    totalBudgetAmount: integer("total_budget_amount").notNull().default(0),
    categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
    plannedAmount: integer("planned_amount").notNull().default(0),
    recurrenceJson: text("recurrence_json"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    monthlyBudgetCategoryIdx: uniqueIndex("monthly_budgets_context_year_month_category_idx").on(
      table.context,
      table.year,
      table.month,
      table.categoryId,
    ),
    monthlyBudgetsUserContextYearMonthIdx: index("monthly_budgets_user_id_context_year_month_idx").on(
      table.userId,
      table.context,
      table.year,
      table.month,
    ),
  }),
);

export const savingsGoals = pgTable(
  "savings_goals",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    context: text("context", { enum: ["personal", "business"] }).notNull(),
    name: text("name").notNull(),
    targetAmount: integer("target_amount").notNull(),
    currentSavedAmount: integer("current_saved_amount").notNull().default(0),
    dueDate: text("due_date"),
    linkedAccountId: text("linked_account_id").references(() => accounts.id, { onDelete: "set null" }),
    status: text("status", { enum: ["active", "paused", "completed", "archived"] })
      .notNull()
      .default("active"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    savingsGoalsUserContextIdx: index("savings_goals_user_id_context_idx").on(table.userId, table.context),
  }),
);

export const savingsGoalContributions = pgTable(
  "savings_goal_contributions",
  {
    id: text("id").primaryKey(),
    goalId: text("goal_id")
      .notNull()
      .references(() => savingsGoals.id, { onDelete: "cascade" }),
    context: text("context", { enum: ["personal", "business"] }).notNull(),
    year: integer("year").notNull(),
    month: integer("month").notNull(),
    plannedAmount: integer("planned_amount").notNull().default(0),
    actualAmount: integer("actual_amount"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    savingsGoalContributionMonthIdx: uniqueIndex("savings_goal_contributions_goal_year_month_idx").on(
      table.goalId,
      table.year,
      table.month,
    ),
  }),
);
