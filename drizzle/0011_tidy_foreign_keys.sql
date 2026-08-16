-- Remove orphan rows so the new foreign keys can be created.
DELETE FROM `clientFilterPresets` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
DELETE FROM `interactions` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`) OR `clientId` NOT IN (SELECT `id` FROM `clients`);--> statement-breakpoint
DELETE FROM `auditLogs` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`) OR `clientId` NOT IN (SELECT `id` FROM `clients`);--> statement-breakpoint
DELETE FROM `appointments` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
UPDATE `appointments` SET `clientId` = NULL WHERE `clientId` IS NOT NULL AND `clientId` NOT IN (SELECT `id` FROM `clients`);--> statement-breakpoint
DELETE FROM `documents` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
UPDATE `documents` SET `clientId` = NULL WHERE `clientId` IS NOT NULL AND `clientId` NOT IN (SELECT `id` FROM `clients`);--> statement-breakpoint
DELETE FROM `aiNotifications` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
UPDATE `aiNotifications` SET `documentId` = NULL WHERE `documentId` IS NOT NULL AND `documentId` NOT IN (SELECT `id` FROM `documents`);--> statement-breakpoint
DELETE FROM `transactions` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
DELETE FROM `anomalies` WHERE `ownerId` NOT IN (SELECT `id` FROM `users`);--> statement-breakpoint
UPDATE `anomalies` SET `transactionId` = NULL WHERE `transactionId` IS NOT NULL AND `transactionId` NOT IN (SELECT `id` FROM `transactions`);--> statement-breakpoint
-- Foreign keys.
ALTER TABLE `clients` ADD CONSTRAINT `clients_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `clientFilterPresets` ADD CONSTRAINT `clientFilterPresets_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `interactions` ADD CONSTRAINT `interactions_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `interactions` ADD CONSTRAINT `interactions_clientId_clients_id_fk` FOREIGN KEY (`clientId`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `auditLogs` ADD CONSTRAINT `auditLogs_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `auditLogs` ADD CONSTRAINT `auditLogs_clientId_clients_id_fk` FOREIGN KEY (`clientId`) REFERENCES `clients`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `appointments` ADD CONSTRAINT `appointments_clientId_clients_id_fk` FOREIGN KEY (`clientId`) REFERENCES `clients`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_clientId_clients_id_fk` FOREIGN KEY (`clientId`) REFERENCES `clients`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `aiNotifications` ADD CONSTRAINT `aiNotifications_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `aiNotifications` ADD CONSTRAINT `aiNotifications_documentId_documents_id_fk` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `anomalies` ADD CONSTRAINT `anomalies_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `anomalies` ADD CONSTRAINT `anomalies_transactionId_transactions_id_fk` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `users_schedule_cron_task_uid_idx` ON `users` (`scheduleCronTaskUid`);
