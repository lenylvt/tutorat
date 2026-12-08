CREATE INDEX `cancellations_lesson_idx` ON `cancellations` (`lesson_id`);--> statement-breakpoint
CREATE INDEX `conversations_lesson_idx` ON `conversations` (`lesson_id`);--> statement-breakpoint
CREATE INDEX `conversations_group_idx` ON `conversations` (`group_id`);--> statement-breakpoint
CREATE INDEX `conversations_owner_idx` ON `conversations` (`owner_id`);--> statement-breakpoint
CREATE INDEX `group_members_student_idx` ON `group_members` (`student_id`);--> statement-breakpoint
CREATE INDEX `lessons_group_idx` ON `lessons` (`group_id`);--> statement-breakpoint
CREATE INDEX `requests_lesson_idx` ON `requests` (`lesson_id`);