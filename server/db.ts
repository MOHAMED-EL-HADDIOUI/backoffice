import {
  and,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  isNotNull,
  lt,
  like,
  or,
  sql,
} from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  anomalies,
  auditLogs,
  appointments,
  clients,
  clientFilterPresets,
  aiNotifications,
  documents,
  InsertUser,
  interactions,
  transactions,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { interactionAudit } from "../shared/audit";
import { prepareTransactionBatch } from "../shared/transactionImport";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  if (user.role || user.openId === ENV.ownerOpenId) {
    values.role = user.role ?? "admin";
    updateSet.role = values.role;
  }
  await db
    .insert(users)
    .values(values)
    .onDuplicateKeyUpdate({ set: updateSet });
}

export async function setUserScheduleTaskUid(
  ownerId: number,
  taskUid: string | null
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db
    .update(users)
    .set({ scheduleCronTaskUid: taskUid })
    .where(eq(users.id, ownerId));
  return { success: true } as const;
}

export async function getUserByScheduleTaskUid(taskUid: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.scheduleCronTaskUid, taskUid))
    .limit(1);
  return result[0];
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return result[0];
}

/** Escape LIKE wildcards so a search term is matched literally — `%`/`_` typed
 * by the user must not turn the pattern into a match-everything scan. */
const escapeLikePattern = (value: string) =>
  value.replace(/[\\%_]/g, match => `\\${match}`);

export async function listClients(
  ownerId: number,
  params: {
    query?: string;
    page?: number;
    pageSize?: number;
    status?: "active" | "lead" | "inactive";
    hasEmail?: boolean;
    sortBy?: "updatedAt" | "name";
    aiCategory?: string;
  } = {}
) {
  const db = await getDb();
  if (!db) return { items: [], total: 0 };
  const {
    query,
    page = 1,
    pageSize = 20,
    status,
    hasEmail,
    sortBy = "updatedAt",
    aiCategory,
  } = params;
  const offset = (page - 1) * pageSize;
  const filters = [eq(clients.ownerId, ownerId)];
  if (query) {
    const escapedQuery = escapeLikePattern(query);
    filters.push(
      or(
        like(clients.name, `%${escapedQuery}%`),
        like(clients.company, `%${escapedQuery}%`),
        like(clients.email, `%${escapedQuery}%`)
      )!
    );
  }
  if (status) filters.push(eq(clients.status, status));
  if (hasEmail === true)
    filters.push(sql`${clients.email} IS NOT NULL AND ${clients.email} <> ''`);
  if (hasEmail === false)
    filters.push(or(eq(clients.email, ""), isNull(clients.email))!);
  if (aiCategory)
    filters.push(
      sql`${clients.id} IN (SELECT clientId FROM documents WHERE ownerId = ${ownerId} AND clientId IS NOT NULL AND JSON_CONTAINS(aiAnalysisJson, JSON_QUOTE(${aiCategory}), '$.categories'))`
    );
  const orderBy = sortBy === "name" ? clients.name : desc(clients.updatedAt);
  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(clients)
      .where(and(...filters))
      .orderBy(orderBy)
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(clients)
      .where(and(...filters)),
  ]);
  const clientIds = items.map(item => item.id);
  const analysisRows = clientIds.length
    ? await db
        .select({
          clientId: documents.clientId,
          aiAnalysisJson: documents.aiAnalysisJson,
        })
        .from(documents)
        .where(
          and(
            eq(documents.ownerId, ownerId),
            inArray(documents.clientId, clientIds)
          )
        )
    : [];
  const categoriesByClient = new Map<number, string[]>();
  for (const row of analysisRows) {
    if (!row.clientId || !row.aiAnalysisJson) continue;
    try {
      const categories = (
        JSON.parse(row.aiAnalysisJson) as { categories?: unknown }
      ).categories;
      if (!Array.isArray(categories)) continue;
      const next = new Set([
        ...(categoriesByClient.get(row.clientId) ?? []),
        ...categories
          .filter((value): value is string => typeof value === "string")
          .slice(0, 8),
      ]);
      categoriesByClient.set(row.clientId, Array.from(next).slice(0, 8));
    } catch {
      /* Ignore malformed historical analysis without breaking CRM listing. */
    }
  }
  return {
    items: items.map(item => ({
      ...item,
      aiCategories: categoriesByClient.get(item.id) ?? [],
    })),
    total: countResult[0]?.count ?? 0,
  };
}

export type SavedClientFilters = {
  query?: string;
  status?: "active" | "lead" | "inactive";
  hasEmail?: boolean;
  sortBy?: "updatedAt" | "name";
  aiCategory?: string;
};

function normalizeSavedClientFilters(value: unknown): SavedClientFilters {
  const input =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  return {
    ...(typeof input.query === "string" && input.query.trim()
      ? { query: input.query.trim().slice(0, 120) }
      : {}),
    ...(input.status === "active" ||
    input.status === "lead" ||
    input.status === "inactive"
      ? { status: input.status }
      : {}),
    ...(typeof input.hasEmail === "boolean"
      ? { hasEmail: input.hasEmail }
      : {}),
    ...(input.sortBy === "updatedAt" || input.sortBy === "name"
      ? { sortBy: input.sortBy }
      : {}),
    ...(typeof input.aiCategory === "string" && input.aiCategory.trim()
      ? { aiCategory: input.aiCategory.trim().slice(0, 40) }
      : {}),
  };
}

export async function listClientFilterPresets(ownerId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(clientFilterPresets)
    .where(eq(clientFilterPresets.ownerId, ownerId))
    .orderBy(desc(clientFilterPresets.updatedAt));
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    filters: normalizeSavedClientFilters(JSON.parse(row.filtersJson)),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

export async function createClientFilterPreset(
  ownerId: number,
  name: string,
  filters: SavedClientFilters
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const safeName = name.trim().slice(0, 80);
  if (safeName.length < 1) throw new Error("Le nom du filtre est obligatoire.");
  const filtersJson = JSON.stringify(normalizeSavedClientFilters(filters));
  await db
    .insert(clientFilterPresets)
    .values({ ownerId, name: safeName, filtersJson });
  return { success: true } as const;
}

export async function updateClientFilterPreset(
  ownerId: number,
  id: number,
  name?: string,
  filters?: SavedClientFilters
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const patch = {
    ...(name !== undefined ? { name: name.trim().slice(0, 80) } : {}),
    ...(filters !== undefined
      ? { filtersJson: JSON.stringify(normalizeSavedClientFilters(filters)) }
      : {}),
  };
  if (patch.name !== undefined && patch.name.length < 1)
    throw new Error("Le nom du filtre est obligatoire.");
  const result = await db
    .update(clientFilterPresets)
    .set(patch)
    .where(
      and(
        eq(clientFilterPresets.id, id),
        eq(clientFilterPresets.ownerId, ownerId)
      )
    );
  return { success: result[0].affectedRows > 0 } as const;
}

export async function deleteClientFilterPreset(ownerId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db
    .delete(clientFilterPresets)
    .where(
      and(
        eq(clientFilterPresets.id, id),
        eq(clientFilterPresets.ownerId, ownerId)
      )
    );
  return { success: result[0].affectedRows > 0 } as const;
}

export async function listAiNotifications(
  ownerId: number,
  options?: { limit?: number; filter?: "all" | "unread" | "read" }
) {
  const db = await getDb();
  if (!db) return [];
  const safeLimit = Math.min(Math.max(options?.limit ?? 30, 1), 100);
  const conditions = [eq(aiNotifications.ownerId, ownerId)];
  if (options?.filter === "unread")
    conditions.push(isNull(aiNotifications.readAt));
  if (options?.filter === "read")
    conditions.push(isNotNull(aiNotifications.readAt));
  return db
    .select()
    .from(aiNotifications)
    .where(and(...conditions))
    .orderBy(desc(aiNotifications.createdAt))
    .limit(safeLimit);
}

export async function createAiNotification(
  ownerId: number,
  input: {
    documentId: number;
    kind: "analysis_completed" | "analysis_failed";
    title: string;
    message: string;
    payload?: unknown;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const title = input.title.trim().slice(0, 180);
  const message = input.message.trim().slice(0, 500);
  if (!title || !message)
    throw new Error("Notification title and message are required.");
  const payloadJson =
    input.payload === undefined
      ? null
      : JSON.stringify(input.payload).slice(0, 10000);
  await db.insert(aiNotifications).values({
    ownerId,
    documentId: input.documentId,
    kind: input.kind,
    title,
    message,
    payloadJson,
  });
  return { success: true } as const;
}

export async function markAiNotificationRead(ownerId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db
    .update(aiNotifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(aiNotifications.id, id),
        eq(aiNotifications.ownerId, ownerId),
        isNull(aiNotifications.readAt)
      )
    );
  return { success: result[0].affectedRows > 0 } as const;
}

export async function markAllAiNotificationsRead(ownerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db
    .update(aiNotifications)
    .set({ readAt: new Date() })
    .where(
      and(eq(aiNotifications.ownerId, ownerId), isNull(aiNotifications.readAt))
    );
  return { success: true, updated: result[0].affectedRows } as const;
}

export async function deleteAiNotification(ownerId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db
    .delete(aiNotifications)
    .where(
      and(eq(aiNotifications.id, id), eq(aiNotifications.ownerId, ownerId))
    );
  return { success: result[0].affectedRows > 0 } as const;
}

export async function persistDocumentAnalysis(
  ownerId: number,
  documentId: number,
  analysis: unknown
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const serialized = JSON.stringify(analysis);
  if (serialized.length > 20000)
    throw new Error("Analysis result is too large");
  const existing = await getDocumentForOwner(ownerId, documentId);
  if (!existing) throw new Error("Document not found");
  const analyzedAt = new Date();
  await db
    .update(documents)
    .set({ aiAnalysisJson: serialized, aiAnalyzedAt: analyzedAt })
    .where(and(eq(documents.id, documentId), eq(documents.ownerId, ownerId)));
  return { documentId, analyzedAt };
}

export async function getDashboardInsights(
  ownerId: number,
  period?: { from?: Date; to?: Date }
) {
  const db = await getDb();
  if (!db)
    return {
      clients: { total: 0, active: 0, lead: 0, inactive: 0 },
      documents: {
        total: 0,
        analyzed: 0,
        draft: 0,
        sent: 0,
        paid: 0,
        overdue: 0,
      },
    };
  if (period?.from && period?.to && period.from > period.to)
    throw new Error("Invalid dashboard period");
  const clientPeriod = [
    eq(clients.ownerId, ownerId),
    ...(period?.from ? [gte(clients.createdAt, period.from)] : []),
    ...(period?.to ? [lt(clients.createdAt, period.to)] : []),
  ];
  const documentPeriod = [
    eq(documents.ownerId, ownerId),
    ...(period?.from ? [gte(documents.createdAt, period.from)] : []),
    ...(period?.to ? [lt(documents.createdAt, period.to)] : []),
  ];
  const [clientCounts, documentCounts, analyzedCount] = await Promise.all([
    db
      .select({ status: clients.status, count: sql<number>`count(*)` })
      .from(clients)
      .where(and(...clientPeriod))
      .groupBy(clients.status),
    db
      .select({ status: documents.status, count: sql<number>`count(*)` })
      .from(documents)
      .where(and(...documentPeriod))
      .groupBy(documents.status),
    db
      .select({ count: sql<number>`count(*)` })
      .from(documents)
      .where(
        and(...documentPeriod, sql`${documents.aiAnalyzedAt} is not null`)
      ),
  ]);
  const byClient = Object.fromEntries(
    clientCounts.map(row => [row.status, Number(row.count)])
  );
  const byDocument = Object.fromEntries(
    documentCounts.map(row => [row.status, Number(row.count)])
  );
  return {
    clients: {
      total: Object.values(byClient).reduce((sum, value) => sum + value, 0),
      active: byClient.active ?? 0,
      lead: byClient.lead ?? 0,
      inactive: byClient.inactive ?? 0,
    },
    documents: {
      total: Object.values(byDocument).reduce((sum, value) => sum + value, 0),
      analyzed: Number(analyzedCount[0]?.count ?? 0),
      draft: byDocument.draft ?? 0,
      sent: byDocument.sent ?? 0,
      paid: byDocument.paid ?? 0,
      overdue: byDocument.overdue ?? 0,
    },
  };
}

export async function getDocumentForOwner(ownerId: number, documentId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [document] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.ownerId, ownerId)))
    .limit(1);
  return document;
}

export async function getClientDetail(ownerId: number, clientId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [client] = await db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.ownerId, ownerId)))
    .limit(1);
  if (!client) return undefined;
  const [clientInteractions, clientDocuments] = await Promise.all([
    db
      .select()
      .from(interactions)
      .where(
        and(
          eq(interactions.clientId, clientId),
          eq(interactions.ownerId, ownerId)
        )
      )
      .orderBy(desc(interactions.happenedAt)),
    db
      .select()
      .from(documents)
      .where(
        and(eq(documents.clientId, clientId), eq(documents.ownerId, ownerId))
      )
      .orderBy(desc(documents.createdAt)),
  ]);
  return {
    client,
    interactions: clientInteractions,
    documents: clientDocuments,
  };
}

export async function listAppointments(ownerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(appointments)
    .where(eq(appointments.ownerId, ownerId))
    .orderBy(appointments.startsAt);
}

export async function listDocuments(
  ownerId: number,
  params: { query?: string; page?: number; pageSize?: number } = {}
) {
  const db = await getDb();
  if (!db) return { items: [], total: 0 };
  const { query, page = 1, pageSize = 20 } = params;
  const offset = (page - 1) * pageSize;
  const filters = [eq(documents.ownerId, ownerId)];
  if (query) {
    const escapedQuery = escapeLikePattern(query);
    filters.push(
      or(
        like(documents.title, `%${escapedQuery}%`),
        like(documents.number, `%${escapedQuery}%`)
      )!
    );
  }
  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(documents)
      .where(and(...filters))
      .orderBy(desc(documents.createdAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(documents)
      .where(and(...filters)),
  ]);
  return { items, total: countResult[0]?.count ?? 0 };
}

export async function listTransactions(ownerId: number) {
  return listTransactionsByPeriod(ownerId);
}

export async function listTransactionsByPeriod(
  ownerId: number,
  period?: { from?: Date; to?: Date }
) {
  const db = await getDb();
  if (!db) return [];
  const filters = [eq(transactions.ownerId, ownerId)];
  if (period?.from)
    filters.push(gte(transactions.transactionDate, period.from));
  if (period?.to) filters.push(lt(transactions.transactionDate, period.to));
  return db
    .select()
    .from(transactions)
    .where(and(...filters))
    .orderBy(desc(transactions.transactionDate));
}

export async function listAnomalies(ownerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(anomalies)
    .where(and(eq(anomalies.ownerId, ownerId), isNull(anomalies.resolvedAt)))
    .orderBy(desc(anomalies.createdAt));
}

export async function listOverdueDocuments(ownerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.ownerId, ownerId),
        eq(documents.kind, "invoice"),
        eq(documents.status, "overdue")
      )
    )
    .orderBy(desc(documents.updatedAt));
}

export async function createClient(
  ownerId: number,
  input: Omit<typeof clients.$inferInsert, "ownerId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(clients).values({ ...input, ownerId });
  return { id: result[0].insertId, ...input, ownerId };
}

export async function updateClient(
  ownerId: number,
  id: number,
  input: Partial<
    Pick<
      typeof clients.$inferInsert,
      "name" | "company" | "email" | "phone" | "status" | "notes"
    >
  >
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.id, id), eq(clients.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Client introuvable ou accès interdit.");
  const result = await db
    .update(clients)
    .set(input)
    .where(and(eq(clients.id, id), eq(clients.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Client introuvable ou accès interdit.");
  return { success: true } as const;
}

export async function deleteClient(ownerId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.id, id), eq(clients.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Client introuvable ou accès interdit.");
  const result = await db
    .delete(clients)
    .where(and(eq(clients.id, id), eq(clients.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Client introuvable ou accès interdit.");
  return { success: true } as const;
}

/** A clientId passed to a write must resolve to the caller's own tenant —
 * otherwise the foreign key would point across the tenant boundary. */
async function assertOwnedClient(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  ownerId: number,
  clientId: number | null | undefined
) {
  if (clientId == null) return;
  const [row] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.ownerId, ownerId)))
    .limit(1);
  if (!row) throw new Error("Client introuvable ou accès interdit.");
}

export async function createAppointment(
  ownerId: number,
  input: Omit<typeof appointments.$inferInsert, "ownerId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await assertOwnedClient(db, ownerId, input.clientId);
  const result = await db.insert(appointments).values({ ...input, ownerId });
  return { id: result[0].insertId, ...input, ownerId };
}

export async function updateAppointment(
  ownerId: number,
  id: number,
  input: Partial<Omit<typeof appointments.$inferInsert, "ownerId">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select({ id: appointments.id })
    .from(appointments)
    .where(and(eq(appointments.id, id), eq(appointments.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Rendez-vous introuvable ou accès interdit.");
  await assertOwnedClient(db, ownerId, input.clientId);
  const result = await db
    .update(appointments)
    .set(input)
    .where(and(eq(appointments.id, id), eq(appointments.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Rendez-vous introuvable ou accès interdit.");
  return { success: true } as const;
}

export async function cancelAppointment(ownerId: number, id: number) {
  return updateAppointment(ownerId, id, { status: "cancelled" });
}

export async function createDocument(
  ownerId: number,
  input: Omit<typeof documents.$inferInsert, "ownerId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await assertOwnedClient(db, ownerId, input.clientId);
  const result = await db.insert(documents).values({ ...input, ownerId });
  return { id: result[0].insertId, ...input, ownerId };
}

const documentTransitions: Record<
  (typeof documents.$inferSelect)["status"],
  readonly (typeof documents.$inferSelect)["status"][]
> = {
  draft: ["draft", "sent"],
  sent: ["sent", "paid", "overdue"],
  overdue: ["overdue", "paid"],
  paid: ["paid"],
};

export function canTransitionDocumentStatus(
  from: (typeof documents.$inferSelect)["status"],
  to: (typeof documents.$inferSelect)["status"]
) {
  return documentTransitions[from].includes(to);
}

export async function updateDocument(
  ownerId: number,
  id: number,
  input: Partial<
    Pick<
      typeof documents.$inferInsert,
      "title" | "description" | "amount" | "status" | "dueDate" | "clientId"
    >
  >
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select({ id: documents.id, status: documents.status })
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Document introuvable ou accès interdit.");
  await assertOwnedClient(db, ownerId, input.clientId);
  if (
    input.status &&
    !canTransitionDocumentStatus(existing.status, input.status)
  )
    throw new Error(
      `Transition de statut invalide : ${existing.status} → ${input.status}.`
    );
  const result = await db
    .update(documents)
    .set(input)
    .where(and(eq(documents.id, id), eq(documents.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Document introuvable ou accès interdit.");
  return { success: true } as const;
}

export async function deleteDocument(ownerId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Document introuvable ou accès interdit.");
  const result = await db
    .delete(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Document introuvable ou accès interdit.");
  return { success: true } as const;
}

export async function updateDocumentStatus(
  ownerId: number,
  id: number,
  status: "draft" | "sent" | "paid" | "overdue"
) {
  return updateDocument(ownerId, id, { status });
}

export async function createAnomaly(
  ownerId: number,
  input: Omit<typeof anomalies.$inferInsert, "ownerId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(anomalies).values({ ...input, ownerId });
  return { id: result[0].insertId, ...input, ownerId };
}

export async function createTransaction(
  ownerId: number,
  input: Omit<typeof transactions.$inferInsert, "ownerId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(transactions).values({ ...input, ownerId });
  return { id: result[0].insertId, ...input, ownerId };
}

export async function createTransactionsBatch(
  ownerId: number,
  inputs: Array<Omit<typeof transactions.$inferInsert, "ownerId">>,
  anomalyInputs: Array<Omit<typeof anomalies.$inferInsert, "ownerId">> = []
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (inputs.length === 0) return { imported: 0, skipped: 0 } as const;
  const keyedValues = prepareTransactionBatch(inputs, new Set());
  if (
    keyedValues.some(input =>
      Number.isNaN(new Date(input.transactionDate).getTime())
    )
  ) {
    throw new Error("Une ou plusieurs dates de transaction sont invalides.");
  }
  const fingerprints = keyedValues
    .map(input => input.importFingerprint)
    .filter((value): value is string => Boolean(value));
  const existing =
    fingerprints.length === 0
      ? []
      : await db
          .select({ importFingerprint: transactions.importFingerprint })
          .from(transactions)
          .where(
            and(
              eq(transactions.ownerId, ownerId),
              inArray(transactions.importFingerprint, fingerprints)
            )
          );
  const existingKeys = new Set(
    existing
      .map(row => row.importFingerprint)
      .filter((value): value is string => Boolean(value))
  );
  const values = prepareTransactionBatch(inputs, existingKeys).map(input => ({
    ...input,
    ownerId,
  }));
  // Transactions and their import anomalies land in one transaction: a
  // partial import must never leave orphaned anomalies or vice versa.
  if (values.length > 0 || anomalyInputs.length > 0) {
    await db.transaction(async tx => {
      if (values.length > 0) await tx.insert(transactions).values(values);
      if (anomalyInputs.length > 0)
        await tx
          .insert(anomalies)
          .values(anomalyInputs.map(input => ({ ...input, ownerId })));
    });
  }
  return {
    imported: values.length,
    skipped: inputs.length - values.length,
  } as const;
}

export async function getDashboardMetrics(
  ownerId: number,
  period?: { from?: Date; to?: Date }
) {
  const db = await getDb();
  if (!db)
    return { revenue: 0, pendingInvoices: 0, todayAppointments: 0, alerts: 0 };
  const documentPeriod = [
    eq(documents.ownerId, ownerId),
    eq(documents.kind, "invoice"),
  ];
  if (period?.from) documentPeriod.push(gte(documents.createdAt, period.from));
  if (period?.to) documentPeriod.push(lt(documents.createdAt, period.to));
  const [paid] = await db
    .select({ value: sql<string>`coalesce(sum(${documents.amount}), 0)` })
    .from(documents)
    .where(and(...documentPeriod, eq(documents.status, "paid")));
  const [pending] = await db
    .select({ value: sql<number>`count(*)` })
    .from(documents)
    .where(and(...documentPeriod, eq(documents.status, "overdue")));
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const [today] = await db
    .select({ value: sql<number>`count(*)` })
    .from(appointments)
    .where(
      and(
        eq(appointments.ownerId, ownerId),
        gte(appointments.startsAt, start),
        lt(appointments.startsAt, end),
        eq(appointments.status, "scheduled")
      )
    );
  const [alertCount] = await db
    .select({ value: sql<number>`count(*)` })
    .from(anomalies)
    .where(and(eq(anomalies.ownerId, ownerId), isNull(anomalies.resolvedAt)));
  return {
    revenue: Number(paid?.value ?? 0),
    pendingInvoices: Number(pending?.value ?? 0),
    todayAppointments: Number(today?.value ?? 0),
    alerts: Number(alertCount?.value ?? 0),
  };
}

export async function recordAuditLog(
  ownerId: number,
  clientId: number,
  action: string,
  details: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(auditLogs).values({ ownerId, clientId, action, details });
}

export async function listClientAuditLogs(ownerId: number, clientId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(auditLogs)
    .where(
      and(eq(auditLogs.ownerId, ownerId), eq(auditLogs.clientId, clientId))
    )
    .orderBy(desc(auditLogs.createdAt));
}

export async function addInteraction(
  ownerId: number,
  input: Omit<typeof interactions.$inferInsert, "ownerId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [client] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.id, input.clientId), eq(clients.ownerId, ownerId)))
    .limit(1);
  if (!client) throw new Error("Client introuvable ou accès interdit.");
  const result = await db.insert(interactions).values({ ...input, ownerId });
  const audit = interactionAudit("created", input);
  await recordAuditLog(ownerId, input.clientId, audit.action, audit.details);
  return { id: result[0].insertId, ...input, ownerId };
}

export async function updateInteraction(
  ownerId: number,
  id: number,
  input: Partial<
    Pick<typeof interactions.$inferInsert, "type" | "summary" | "happenedAt">
  >
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select()
    .from(interactions)
    .where(and(eq(interactions.id, id), eq(interactions.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Interaction introuvable ou accès interdit.");
  const result = await db
    .update(interactions)
    .set(input)
    .where(and(eq(interactions.id, id), eq(interactions.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Interaction introuvable ou accès interdit.");
  const audit = interactionAudit("updated", { id });
  await recordAuditLog(ownerId, existing.clientId, audit.action, audit.details);
  return { success: true } as const;
}

export async function deleteInteraction(ownerId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [existing] = await db
    .select()
    .from(interactions)
    .where(and(eq(interactions.id, id), eq(interactions.ownerId, ownerId)))
    .limit(1);
  if (!existing) throw new Error("Interaction introuvable ou accès interdit.");
  const result = await db
    .delete(interactions)
    .where(and(eq(interactions.id, id), eq(interactions.ownerId, ownerId)));
  if (!result[0]?.affectedRows)
    throw new Error("Interaction introuvable ou accès interdit.");
  const audit = interactionAudit("deleted", { id });
  await recordAuditLog(ownerId, existing.clientId, audit.action, audit.details);
  return { success: true } as const;
}
