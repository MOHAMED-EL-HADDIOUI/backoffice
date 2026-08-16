ALTER TABLE `transactions` ADD `importFingerprint` varchar(64);--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_owner_fingerprint_unique` ON `transactions` (`ownerId`,`importFingerprint`);