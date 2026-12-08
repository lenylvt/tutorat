CREATE TABLE `open_hour_audiences` (
	`lesson_id` text NOT NULL,
	`kind` text NOT NULL,
	`value` text NOT NULL,
	PRIMARY KEY(`lesson_id`, `kind`, `value`),
	FOREIGN KEY (`lesson_id`) REFERENCES `open_hours`(`lesson_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `open_hours` (
	`lesson_id` text PRIMARY KEY NOT NULL,
	`capacity` integer NOT NULL,
	`description` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`lesson_id`) REFERENCES `lessons`(`id`) ON UPDATE no action ON DELETE cascade
);
