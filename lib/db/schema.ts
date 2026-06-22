import { boolean, index, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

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
