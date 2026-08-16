import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createTransactionsBatch, getDb } from "./db";
import { transactions } from "../drizzle/schema";

// Integration test: exercises the real MySQL/TiDB connection, so it only runs
// where the platform provides DATABASE_URL.
describe.skipIf(!process.env.DATABASE_URL)(
  "createTransactionsBatch idempotency",
  () => {
    it("returns skipped on a second import with the same persisted fingerprint", async () => {
      const ownerId = 2147483000;
      const row = {
        externalId: "vitest-idempotency-row",
        description: "Vitest idempotency check",
        amount: "17.25",
        transactionDate: new Date("2026-06-24T00:00:00.000Z"),
        category: "Testing",
        source: "csv" as const,
      };

      try {
        const first = await createTransactionsBatch(ownerId, [row]);
        const second = await createTransactionsBatch(ownerId, [row]);
        expect(first).toEqual({ imported: 1, skipped: 0 });
        expect(second).toEqual({ imported: 0, skipped: 1 });
      } finally {
        const db = await getDb();
        if (db)
          await db
            .delete(transactions)
            .where(
              and(
                eq(transactions.ownerId, ownerId),
                eq(transactions.externalId, row.externalId)
              )
            );
      }
    });
  }
);
