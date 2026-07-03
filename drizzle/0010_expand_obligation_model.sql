ALTER TABLE "obligations" ADD COLUMN "title" text DEFAULT 'Obrigação' NOT NULL;
--> statement-breakpoint
ALTER TABLE "obligations" ADD COLUMN "description" text;
--> statement-breakpoint
ALTER TABLE "obligations" ADD COLUMN "category_id" text REFERENCES "categories"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "obligations" ADD COLUMN "account_id" text REFERENCES "accounts"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "obligations" ADD COLUMN "context" text DEFAULT 'personal' NOT NULL;
--> statement-breakpoint
ALTER TABLE "obligations" ADD COLUMN "recurrence_json" text;
--> statement-breakpoint
ALTER TABLE "obligations" ADD COLUMN "source" text DEFAULT 'manual' NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "obligations_user_id_context_due_date_idx" ON "obligations" ("user_id", "context", "due_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "obligations_user_id_category_id_due_date_idx" ON "obligations" ("user_id", "category_id", "due_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "obligations_user_id_account_id_due_date_idx" ON "obligations" ("user_id", "account_id", "due_date");
