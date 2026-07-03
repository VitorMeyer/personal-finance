import postgres from "postgres";

const TEST_DATABASE_URL_KEYS = [
  "AUTH_TEST_DATABASE_URL",
  "TEST_DATABASE_URL",
  "DATABASE_TEST_URL",
  "POSTGRES_TEST_DATABASE_URL",
  "DATABASE_URL",
] as const;

const RESET_TABLES = [
  "savings_goal_contributions",
  "savings_goals",
  "monthly_budgets",
  "transaction_tags",
  "transactions",
  "obligations",
  "installment_plans",
  "credit_card_bills",
  "import_batches",
  "tags",
  "categories",
  "accounts",
  "audit_logs",
  "sessions",
  "users",
] as const;

const CREATE_TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY,
    email text NOT NULL,
    password_hash text NOT NULL,
    name text,
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  "CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email)",
  `CREATE TABLE IF NOT EXISTS sessions (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_jti text NOT NULL,
    expires_at text NOT NULL,
    created_at text NOT NULL,
    revoked_at text
  )`,
  "CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_jti_idx ON sessions (token_jti)",
  "CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id)",
  "CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at)",
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id text PRIMARY KEY,
    user_id text,
    action text NOT NULL,
    resource_type text,
    resource_id text,
    details text,
    ip_address text,
    user_agent text,
    created_at text NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS audit_logs_user_id_created_at_idx ON audit_logs (user_id, created_at)",
  `CREATE TABLE IF NOT EXISTS accounts (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    type text NOT NULL,
    context text NOT NULL,
    balance integer NOT NULL DEFAULT 0,
    currency text NOT NULL DEFAULT 'BRL',
    institution text,
    credit_card_opening_day integer,
    credit_card_due_day integer,
    credit_card_payment_day integer,
    payment_account_id text REFERENCES accounts(id) ON DELETE SET NULL,
    credit_limit integer,
    is_active boolean NOT NULL DEFAULT true
  )`,
  "CREATE INDEX IF NOT EXISTS accounts_user_id_context_idx ON accounts (user_id, context)",
  `CREATE TABLE IF NOT EXISTS categories (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    kind text NOT NULL,
    context text,
    parent_id text,
    color text,
    icon text
  )`,
  "CREATE INDEX IF NOT EXISTS categories_user_id_kind_idx ON categories (user_id, kind)",
  `CREATE TABLE IF NOT EXISTS tags (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    color text
  )`,
  "CREATE INDEX IF NOT EXISTS tags_user_id_name_idx ON tags (user_id, name)",
  `CREATE TABLE IF NOT EXISTS import_batches (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name text NOT NULL,
    source text NOT NULL,
    row_count integer NOT NULL,
    imported_at text NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS import_batches_user_id_imported_at_idx ON import_batches (user_id, imported_at)",
  `CREATE TABLE IF NOT EXISTS credit_card_bills (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    reference_year integer NOT NULL,
    reference_month integer NOT NULL,
    opening_date text NOT NULL,
    closing_date text NOT NULL,
    due_date text NOT NULL,
    expected_payment_date text NOT NULL,
    paid_at text,
    status text NOT NULL DEFAULT 'open',
    total_amount integer NOT NULL DEFAULT 0,
    payment_transaction_id text,
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS credit_card_bills_user_account_reference_idx
    ON credit_card_bills (user_id, account_id, reference_year, reference_month)`,
  "CREATE INDEX IF NOT EXISTS credit_card_bills_user_id_period_idx ON credit_card_bills (user_id, reference_year, reference_month)",
  "CREATE INDEX IF NOT EXISTS credit_card_bills_user_id_status_due_date_idx ON credit_card_bills (user_id, status, due_date)",
  `CREATE TABLE IF NOT EXISTS installment_plans (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    category_id text NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    context text NOT NULL,
    description text NOT NULL,
    purchase_date text NOT NULL,
    total_amount integer NOT NULL,
    installment_amount integer NOT NULL,
    installment_count integer NOT NULL,
    first_installment_number integer NOT NULL DEFAULT 1,
    import_source text,
    import_group_key text,
    status text NOT NULL DEFAULT 'active',
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS installment_plans_user_id_status_idx ON installment_plans (user_id, status)",
  "CREATE INDEX IF NOT EXISTS installment_plans_user_id_import_group_key_idx ON installment_plans (user_id, import_group_key)",
  `CREATE TABLE IF NOT EXISTS transactions (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text,
    category text NOT NULL,
    category_id text,
    amount integer NOT NULL,
    type text NOT NULL,
    date text NOT NULL,
    context text,
    account_id text,
    import_batch_id text,
    import_source text,
    credit_card_bill_id text REFERENCES credit_card_bills(id) ON DELETE SET NULL,
    installment_plan_id text REFERENCES installment_plans(id) ON DELETE SET NULL,
    installment_number integer,
    installment_count integer,
    source_transaction_id text,
    projection_status text,
    purchase_date text,
    recurrence_json text,
    installment_json text,
    reimbursement_json text
  )`,
  "CREATE INDEX IF NOT EXISTS transactions_user_id_date_idx ON transactions (user_id, date)",
  "CREATE INDEX IF NOT EXISTS transactions_user_id_context_date_idx ON transactions (user_id, context, date)",
  "CREATE INDEX IF NOT EXISTS transactions_credit_card_bill_id_idx ON transactions (credit_card_bill_id)",
  "CREATE INDEX IF NOT EXISTS transactions_user_id_installment_plan_id_idx ON transactions (user_id, installment_plan_id)",
  "CREATE INDEX IF NOT EXISTS transactions_user_id_projection_status_idx ON transactions (user_id, projection_status)",
  `CREATE TABLE IF NOT EXISTS transaction_tags (
    transaction_id text NOT NULL,
    tag_id text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS obligations (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    transaction_id text REFERENCES transactions(id) ON DELETE SET NULL,
    credit_card_bill_id text REFERENCES credit_card_bills(id) ON DELETE SET NULL,
    title text NOT NULL DEFAULT 'Obrigação',
    description text,
    category_id text REFERENCES categories(id) ON DELETE SET NULL,
    account_id text REFERENCES accounts(id) ON DELETE SET NULL,
    context text NOT NULL DEFAULT 'personal',
    type text NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    amount integer NOT NULL,
    due_date text NOT NULL,
    paid_at text,
    recurrence_json text,
    source text NOT NULL DEFAULT 'manual',
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS obligations_user_id_due_date_idx ON obligations (user_id, due_date)",
  "CREATE INDEX IF NOT EXISTS obligations_user_id_status_due_date_idx ON obligations (user_id, status, due_date)",
  `CREATE TABLE IF NOT EXISTS monthly_budgets (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    context text NOT NULL,
    year integer NOT NULL,
    month integer NOT NULL,
    total_budget_amount integer NOT NULL DEFAULT 0,
    category_id text REFERENCES categories(id) ON DELETE SET NULL,
    planned_amount integer NOT NULL DEFAULT 0,
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS monthly_budgets_context_year_month_category_idx
    ON monthly_budgets (context, year, month, category_id)`,
  `CREATE INDEX IF NOT EXISTS monthly_budgets_user_id_context_year_month_idx
    ON monthly_budgets (user_id, context, year, month)`,
  `CREATE TABLE IF NOT EXISTS savings_goals (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    context text NOT NULL,
    name text NOT NULL,
    target_amount integer NOT NULL,
    current_saved_amount integer NOT NULL DEFAULT 0,
    due_date text,
    linked_account_id text REFERENCES accounts(id) ON DELETE SET NULL,
    status text NOT NULL DEFAULT 'active',
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS savings_goals_user_id_context_idx ON savings_goals (user_id, context)",
  `CREATE TABLE IF NOT EXISTS savings_goal_contributions (
    id text PRIMARY KEY,
    goal_id text NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
    context text NOT NULL,
    year integer NOT NULL,
    month integer NOT NULL,
    planned_amount integer NOT NULL DEFAULT 0,
    actual_amount integer,
    created_at text NOT NULL,
    updated_at text NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS savings_goal_contributions_goal_year_month_idx
    ON savings_goal_contributions (goal_id, year, month)`,
] as const;

const ALTER_TABLE_STATEMENTS = [
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS credit_card_opening_day integer",
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS credit_card_due_day integer",
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS credit_card_payment_day integer",
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS payment_account_id text",
  "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS credit_limit integer",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS credit_card_bill_id text",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS installment_plan_id text",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS installment_number integer",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS installment_count integer",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS source_transaction_id text",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS projection_status text",
  "ALTER TABLE transactions ADD COLUMN IF NOT EXISTS purchase_date text",
  "ALTER TABLE import_batches ADD COLUMN IF NOT EXISTS statement_metadata_json text",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS title text NOT NULL DEFAULT 'Obrigação'",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS description text",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS category_id text",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS account_id text",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS context text NOT NULL DEFAULT 'personal'",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS recurrence_json text",
  "ALTER TABLE obligations ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual'",
  "CREATE INDEX IF NOT EXISTS obligations_user_id_context_due_date_idx ON obligations (user_id, context, due_date)",
  "CREATE INDEX IF NOT EXISTS obligations_user_id_category_id_due_date_idx ON obligations (user_id, category_id, due_date)",
  "CREATE INDEX IF NOT EXISTS obligations_user_id_account_id_due_date_idx ON obligations (user_id, account_id, due_date)",
] as const;

type PostgresClient = ReturnType<typeof postgres>;

type AuthTestEnv = {
  cleanup: () => Promise<void>;
  databaseUrl: string;
  dbUrl: string;
  ready: Promise<void>;
  dbPath: string;
};

const getEnvDatabaseUrl = () => {
  for (const key of TEST_DATABASE_URL_KEYS) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }

  throw new Error("Set TEST_DATABASE_URL or DATABASE_URL before running auth database tests.");
};

const assertSafeTestDatabaseUrl = (databaseUrl: string) => {
  const parsed = new URL(databaseUrl);
  const databaseName = parsed.pathname.replace(/^\//, "").toLowerCase();
  const isExplicitlyAllowed = process.env.ALLOW_DATABASE_RESET === "true";
  const isClearlyTestDatabase = databaseName.includes("test") || parsed.hostname.includes("test");

  if (!isExplicitlyAllowed && !isClearlyTestDatabase) {
    throw new Error("Refusing to reset PostgreSQL database without a test database URL.");
  }
};

const createClient = (databaseUrl: string) =>
  postgres(databaseUrl, {
    onnotice: () => undefined,
    prepare: false,
  });

const migrateAuthTestDatabase = async (sql: PostgresClient) => {
  for (const statement of CREATE_TABLE_STATEMENTS) {
    await sql.unsafe(statement);
  }

  for (const statement of ALTER_TABLE_STATEMENTS) {
    await sql.unsafe(statement);
  }
};

const resetAuthTestDatabase = async (sql: PostgresClient) => {
  await sql.unsafe(`TRUNCATE TABLE ${RESET_TABLES.join(", ")} RESTART IDENTITY CASCADE`);
};

export function setupAuthTestEnv(name: string): AuthTestEnv {
  process.env.AUTH_SECRET = "test-auth-secret-with-at-least-32-characters";
  process.env.AUTH_SESSION_DAYS = "7";

  const databaseUrl = getEnvDatabaseUrl();
  assertSafeTestDatabaseUrl(databaseUrl);
  process.env.DATABASE_URL = databaseUrl;
  process.env.AUTH_TEST_NAME = name;

  const setupSql = createClient(databaseUrl);
  const ready = migrateAuthTestDatabase(setupSql).then(() => resetAuthTestDatabase(setupSql));

  return {
    databaseUrl,
    dbUrl: databaseUrl,
    dbPath: databaseUrl,
    ready,
    cleanup: async () => {
      await ready;
      await resetAuthTestDatabase(setupSql);
      await setupSql.end();

      const { closeDatabaseConnection } = await import("../db/client.ts");
      await closeDatabaseConnection();
    },
  };
}
