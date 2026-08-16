import { createHash } from "node:crypto";

export type TransactionFingerprintInput = {
  description: string;
  amount: string | number;
  transactionDate: string | Date;
  category?: string | null;
};

function normalizeAmount(value: string | number) {
  const numeric = Number(String(value).trim().replace(",", "."));
  return Number.isFinite(numeric) ? numeric.toFixed(2) : String(value).trim();
}

function normalizeDate(value: string | Date) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value).trim().toLowerCase()
    : date.toISOString().slice(0, 10);
}

export function buildTransactionFingerprint(
  input: TransactionFingerprintInput
) {
  // The category is intentionally excluded: re-categorizing a transaction
  // must not change its fingerprint, or it would be re-imported as a duplicate.
  const canonical = [
    input.description.trim().replace(/\s+/g, " ").toLowerCase(),
    normalizeAmount(input.amount),
    normalizeDate(input.transactionDate),
  ].join("|");
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}
