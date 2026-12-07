CREATE TABLE `allowed_emails` (
	`email` text PRIMARY KEY NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
DROP TABLE `allowed_identifiants`;--> statement-breakpoint
DROP INDEX `users_identifiant_unique`;--> statement-breakpoint
ALTER TABLE `users` DROP COLUMN `identifiant`;--> statement-breakpoint
ALTER TABLE `users` DROP COLUMN `personal_email`;