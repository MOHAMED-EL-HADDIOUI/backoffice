CREATE TABLE `revokedSessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jti` varchar(128) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `revokedSessions_id` PRIMARY KEY(`id`)
);--> statement-breakpoint
CREATE UNIQUE INDEX `revoked_sessions_jti_unique` ON `revokedSessions` (`jti`);--> statement-breakpoint
CREATE INDEX `revoked_sessions_expires_at_idx` ON `revokedSessions` (`expiresAt`);
