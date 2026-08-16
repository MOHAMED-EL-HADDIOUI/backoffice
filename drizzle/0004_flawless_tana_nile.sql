CREATE INDEX `anomalies_owner_resolved_idx` ON `anomalies` (`ownerId`,`resolvedAt`);--> statement-breakpoint
CREATE INDEX `appointments_owner_starts_idx` ON `appointments` (`ownerId`,`startsAt`);--> statement-breakpoint
CREATE INDEX `audit_owner_client_idx` ON `auditLogs` (`ownerId`,`clientId`);--> statement-breakpoint
CREATE INDEX `clients_owner_updated_idx` ON `clients` (`ownerId`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `documents_owner_created_idx` ON `documents` (`ownerId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `documents_owner_number_idx` ON `documents` (`ownerId`,`number`);--> statement-breakpoint
CREATE INDEX `interactions_owner_client_idx` ON `interactions` (`ownerId`,`clientId`);--> statement-breakpoint
CREATE INDEX `transactions_owner_date_idx` ON `transactions` (`ownerId`,`transactionDate`);--> statement-breakpoint
CREATE INDEX `transactions_owner_external_idx` ON `transactions` (`ownerId`,`externalId`);