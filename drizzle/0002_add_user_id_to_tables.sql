ALTER TABLE "accounts" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "categories" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "tags" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "transactions" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "import_batches" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "monthly_budgets" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "savings_goals" ADD "user_id" text REFERENCES "users"("id") ON UPDATE no action ON DELETE cascade;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "accounts_user_id_idx" ON "accounts" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "categories_user_id_idx" ON "categories" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tags_user_id_idx" ON "tags" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_user_id_idx" ON "transactions" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "import_batches_user_id_idx" ON "import_batches" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "monthly_budgets_user_id_idx" ON "monthly_budgets" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "savings_goals_user_id_idx" ON "savings_goals" ("user_id");
