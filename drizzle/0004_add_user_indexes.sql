CREATE INDEX IF NOT EXISTS `accounts_user_id_context_idx` ON `accounts` (`user_id`, `context`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_user_id_date_idx` ON `transactions` (`user_id`, `date`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_user_id_context_date_idx` ON `transactions` (`user_id`, `context`, `date`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `categories_user_id_kind_idx` ON `categories` (`user_id`, `kind`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `tags_user_id_name_idx` ON `tags` (`user_id`, `name`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `monthly_budgets_user_id_context_year_month_idx` ON `monthly_budgets` (`user_id`, `context`, `year`, `month`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `savings_goals_user_id_context_idx` ON `savings_goals` (`user_id`, `context`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `import_batches_user_id_imported_at_idx` ON `import_batches` (`user_id`, `imported_at`);
