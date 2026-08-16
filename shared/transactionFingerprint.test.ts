import { describe, expect, it } from "vitest";
import { buildTransactionFingerprint } from "./transactionFingerprint";

describe("transaction fingerprint", () => {
  it("is stable across equivalent whitespace and date representations", () => {
    const first = buildTransactionFingerprint({
      description: "  Abonnement logiciel ",
      amount: "-89.50",
      transactionDate: "2026-06-24",
      category: "Services",
    });
    const second = buildTransactionFingerprint({
      description: "Abonnement logiciel",
      amount: "-89.5",
      transactionDate: "2026-06-24T00:00:00.000Z",
      category: " Services ",
    });
    expect(first).toBe(second);
  });

  it("changes when a business-significant field changes", () => {
    const first = buildTransactionFingerprint({
      description: "Virement",
      amount: "100",
      transactionDate: "2026-06-24",
      category: "Ventes",
    });
    const second = buildTransactionFingerprint({
      description: "Virement",
      amount: "101",
      transactionDate: "2026-06-24",
      category: "Ventes",
    });
    expect(first).not.toBe(second);
  });
});

describe("transaction import policy", () => {
  it("skips persisted fingerprints and duplicate rows in the same batch", async () => {
    const { prepareTransactionBatch } = await import("./transactionImport");
    const row = {
      description: "Abonnement",
      amount: "10",
      transactionDate: "2026-06-24",
      category: "Services",
    };
    const fingerprint = buildTransactionFingerprint(row);
    const result = prepareTransactionBatch([row, row], new Set([fingerprint]));
    expect(result).toHaveLength(0);
  });
});
