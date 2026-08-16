import {
  decimal,
  int,
  index,
  uniqueIndex,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable(
  "users",
  {
    id: int("id").autoincrement().primaryKey(),
    openId: varchar("openId", { length: 64 }).notNull().unique(),
    name: text("name"),
    email: varchar("email", { length: 320 }),
    loginMethod: varchar("loginMethod", { length: 64 }),
    role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
    scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  },
  table => ({
    scheduleCronTask: index("users_schedule_cron_task_uid_idx").on(
      table.scheduleCronTaskUid
    ),
  })
);

export const clients = mysqlTable(
  "clients",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    name: varchar("name", { length: 180 }).notNull(),
    company: varchar("company", { length: 180 }),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 40 }),
    status: mysqlEnum("status", ["active", "lead", "inactive"])
      .default("active")
      .notNull(),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    ownerUpdated: index("clients_owner_updated_idx").on(
      table.ownerId,
      table.updatedAt
    ),
  })
);

export const clientFilterPresets = mysqlTable(
  "clientFilterPresets",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    name: varchar("name", { length: 80 }).notNull(),
    filtersJson: text("filtersJson").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    ownerName: uniqueIndex("client_filter_presets_owner_name_unique").on(
      table.ownerId,
      table.name
    ),
    ownerUpdated: index("client_filter_presets_owner_updated_idx").on(
      table.ownerId,
      table.updatedAt
    ),
  })
);

export const interactions = mysqlTable(
  "interactions",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    clientId: int("clientId")
      .notNull()
      .references(() => clients.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    type: mysqlEnum("type", ["email", "call", "meeting", "note"]).notNull(),
    summary: text("summary").notNull(),
    happenedAt: timestamp("happenedAt").defaultNow().notNull(),
  },
  table => ({
    ownerClient: index("interactions_owner_client_idx").on(
      table.ownerId,
      table.clientId
    ),
  })
);

export const auditLogs = mysqlTable(
  "auditLogs",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    clientId: int("clientId")
      .notNull()
      .references(() => clients.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    action: varchar("action", { length: 80 }).notNull(),
    details: text("details").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    ownerClient: index("audit_owner_client_idx").on(
      table.ownerId,
      table.clientId
    ),
  })
);

export const appointments = mysqlTable(
  "appointments",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    clientId: int("clientId").references(() => clients.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    title: varchar("title", { length: 180 }).notNull(),
    startsAt: timestamp("startsAt").notNull(),
    endsAt: timestamp("endsAt").notNull(),
    status: mysqlEnum("status", ["scheduled", "completed", "cancelled"])
      .default("scheduled")
      .notNull(),
    reminderMinutes: int("reminderMinutes").default(60).notNull(),
    notes: text("notes"),
  },
  table => ({
    ownerStarts: index("appointments_owner_starts_idx").on(
      table.ownerId,
      table.startsAt
    ),
  })
);

export const documents = mysqlTable(
  "documents",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    clientId: int("clientId").references(() => clients.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    kind: mysqlEnum("kind", ["quote", "invoice"]).notNull(),
    number: varchar("number", { length: 40 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description"),
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    status: mysqlEnum("status", ["draft", "sent", "paid", "overdue"])
      .default("draft")
      .notNull(),
    dueDate: timestamp("dueDate"),
    aiAnalysisJson: text("aiAnalysisJson"),
    aiAnalyzedAt: timestamp("aiAnalyzedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    ownerCreated: index("documents_owner_created_idx").on(
      table.ownerId,
      table.createdAt
    ),
    ownerNumber: index("documents_owner_number_idx").on(
      table.ownerId,
      table.number
    ),
  })
);

export const aiNotifications = mysqlTable(
  "aiNotifications",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    documentId: int("documentId").references(() => documents.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    kind: mysqlEnum("kind", [
      "analysis_completed",
      "analysis_failed",
    ]).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    message: varchar("message", { length: 500 }).notNull(),
    payloadJson: text("payloadJson"),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    ownerCreated: index("ai_notifications_owner_created_idx").on(
      table.ownerId,
      table.createdAt
    ),
    ownerRead: index("ai_notifications_owner_read_idx").on(
      table.ownerId,
      table.readAt
    ),
  })
);

export const transactions = mysqlTable(
  "transactions",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    externalId: varchar("externalId", { length: 120 }),
    importFingerprint: varchar("importFingerprint", { length: 64 }),
    description: varchar("description", { length: 240 }).notNull(),
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    transactionDate: timestamp("transactionDate").notNull(),
    category: varchar("category", { length: 100 }),
    source: mysqlEnum("source", ["manual", "csv", "plaid"])
      .default("manual")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    ownerDate: index("transactions_owner_date_idx").on(
      table.ownerId,
      table.transactionDate
    ),
    ownerExternal: index("transactions_owner_external_idx").on(
      table.ownerId,
      table.externalId
    ),
    ownerFingerprint: uniqueIndex("transactions_owner_fingerprint_unique").on(
      table.ownerId,
      table.importFingerprint
    ),
  })
);

export const anomalies = mysqlTable(
  "anomalies",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    transactionId: int("transactionId").references(() => transactions.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    kind: mysqlEnum("kind", ["duplicate", "unusual_amount"]).notNull(),
    severity: mysqlEnum("severity", ["low", "medium", "high"])
      .default("medium")
      .notNull(),
    message: text("message").notNull(),
    resolvedAt: timestamp("resolvedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    ownerResolved: index("anomalies_owner_resolved_idx").on(
      table.ownerId,
      table.resolvedAt
    ),
  })
);

// Tombstones for sessions revoked via logout. Persisted (not in-memory) so a
// logout survives restarts and applies to every instance; rows are pruned
// once past the JWT expiry they invalidate.
export const revokedSessions = mysqlTable(
  "revokedSessions",
  {
    id: int("id").autoincrement().primaryKey(),
    jti: varchar("jti", { length: 128 }).notNull(),
    expiresAt: timestamp("expiresAt").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    jtiUnique: uniqueIndex("revoked_sessions_jti_unique").on(table.jti),
    expiresAtIdx: index("revoked_sessions_expires_at_idx").on(
      table.expiresAt
    ),
  })
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Client = typeof clients.$inferSelect;
export type ClientFilterPreset = typeof clientFilterPresets.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type AiNotification = typeof aiNotifications.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Anomaly = typeof anomalies.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type RevokedSession = typeof revokedSessions.$inferSelect;
