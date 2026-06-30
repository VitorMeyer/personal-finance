ALTER TABLE "accounts" ADD COLUMN "credit_card_opening_day" integer;
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "credit_card_due_day" integer;
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "credit_card_payment_day" integer;
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "credit_limit" integer;
--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "credit_card_bill_id" text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "credit_card_bills" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "account_id" text NOT NULL REFERENCES "accounts"("id") ON DELETE CASCADE,
  "reference_year" integer NOT NULL,
  "reference_month" integer NOT NULL,
  "opening_date" text NOT NULL,
  "closing_date" text NOT NULL,
  "due_date" text NOT NULL,
  "expected_payment_date" text NOT NULL,
  "paid_at" text,
  "status" text DEFAULT 'open' NOT NULL,
  "total_amount" integer DEFAULT 0 NOT NULL,
  "payment_transaction_id" text,
  "created_at" text NOT NULL,
  "updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "obligations" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "transaction_id" text REFERENCES "transactions"("id") ON DELETE SET NULL,
  "credit_card_bill_id" text REFERENCES "credit_card_bills"("id") ON DELETE SET NULL,
  "type" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "amount" integer NOT NULL,
  "due_date" text NOT NULL,
  "paid_at" text,
  "created_at" text NOT NULL,
  "updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "credit_card_bills_user_id_period_idx" ON "credit_card_bills" ("user_id", "reference_year", "reference_month");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "credit_card_bills_user_id_status_due_date_idx" ON "credit_card_bills" ("user_id", "status", "due_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "obligations_user_id_due_date_idx" ON "obligations" ("user_id", "due_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "obligations_user_id_status_due_date_idx" ON "obligations" ("user_id", "status", "due_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transactions_credit_card_bill_id_idx" ON "transactions" ("credit_card_bill_id");
