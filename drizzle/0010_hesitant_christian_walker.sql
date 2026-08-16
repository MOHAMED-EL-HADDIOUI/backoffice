CREATE TABLE `aiNotifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerId` int NOT NULL,
	`documentId` int,
	`kind` enum('analysis_completed','analysis_failed') NOT NULL,
	`title` varchar(180) NOT NULL,
	`message` varchar(500) NOT NULL,
	`payloadJson` text,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `aiNotifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `ai_notifications_owner_created_idx` ON `aiNotifications` (`ownerId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `ai_notifications_owner_read_idx` ON `aiNotifications` (`ownerId`,`readAt`);