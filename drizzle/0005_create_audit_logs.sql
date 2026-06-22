CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text,
  `action` text NOT NULL,
  `resource_type` text,
  `resource_id` text,
  `details` text,
  `ip_address` text,
  `user_agent` text,
  `created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `audit_logs_user_id_created_at_idx` ON `audit_logs` (`user_id`, `created_at`);
