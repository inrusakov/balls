CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`updated` integer NOT NULL,
	`status` text NOT NULL,
	`data` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `active_rooms` ON `rooms` (`status`,`updated`);