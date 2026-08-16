CREATE TABLE `clientFilterPresets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerId` int NOT NULL,
	`name` varchar(80) NOT NULL,
	`filtersJson` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clientFilterPresets_id` PRIMARY KEY(`id`),
	CONSTRAINT `client_filter_presets_owner_name_unique` UNIQUE(`ownerId`,`name`)
);
--> statement-breakpoint
CREATE INDEX `client_filter_presets_owner_updated_idx` ON `clientFilterPresets` (`ownerId`,`updatedAt`);