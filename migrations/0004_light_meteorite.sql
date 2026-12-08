ALTER TABLE `requests` ADD `kind` text DEFAULT 'lesson' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `conversation_id` text;