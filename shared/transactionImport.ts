import {
  buildTransactionFingerprint,
  type TransactionFingerprintInput,
} from "./transactionFingerprint";

export type ImportTransactionInput = TransactionFingerprintInput &
  Record<string, unknown>;

export function prepareTransactionBatch<T extends ImportTransactionInput>(
  inputs: T[],
  existingFingerprints: ReadonlySet<string>
) {
  const keyed = inputs.map(input => ({
    ...input,
    importFingerprint:
      typeof input.importFingerprint === "string"
        ? input.importFingerprint
        : buildTransactionFingerprint(input),
  }));
  const unique = Array.from(
    new Map(keyed.map(input => [input.importFingerprint, input])).values()
  );
  return unique.filter(
    input => !existingFingerprints.has(input.importFingerprint)
  );
}
