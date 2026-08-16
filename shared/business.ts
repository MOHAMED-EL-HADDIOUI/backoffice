export type AccountingRow = {
  description: string;
  amount: number;
  category?: string | null;
  transactionDate?: string | Date | null;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDateMs(value: string | Date | null | undefined): number | null {
  if (value == null) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function detectTransactionAnomalies(
  rows: AccountingRow[],
  duplicateWindowDays = 7
) {
  const anomalies: Array<{
    kind: "duplicate" | "unusual_amount";
    severity: "medium" | "high";
    message: string;
  }> = [];
  // Most recent occurrence date per description+amount key (null when unknown).
  const seen = new Map<string, number | null>();
  for (const row of rows) {
    const key = `${row.description.trim().toLowerCase()}|${row.amount.toFixed(2)}`;
    const dateMs = toDateMs(row.transactionDate);
    if (seen.has(key)) {
      // Same description and amount count as a possible duplicate only when
      // the dates are close. Rows missing a date can't be compared, so they
      // stay flagged rather than silently passing.
      const previousDateMs = seen.get(key);
      const withinWindow =
        previousDateMs == null ||
        dateMs == null ||
        Math.abs(dateMs - previousDateMs) <= duplicateWindowDays * MS_PER_DAY;
      if (withinWindow)
        anomalies.push({
          kind: "duplicate",
          severity: "high",
          message: `Transaction possiblement en doublon : ${row.description} (${row.amount.toFixed(2)} €)`,
        });
      seen.set(key, dateMs ?? previousDateMs ?? null);
    } else {
      seen.set(key, dateMs);
    }
    if (Math.abs(row.amount) >= 5000)
      anomalies.push({
        kind: "unusual_amount",
        severity: "medium",
        message: `Montant inhabituel à vérifier : ${row.description} (${row.amount.toFixed(2)} €)`,
      });
  }
  return anomalies;
}

export function calculateProfitAndLoss(rows: AccountingRow[]) {
  const revenue = rows
    .filter(row => row.amount > 0)
    .reduce((sum, row) => sum + row.amount, 0);
  const expenses = rows
    .filter(row => row.amount < 0)
    .reduce((sum, row) => sum + Math.abs(row.amount), 0);
  return { revenue, expenses, net: revenue - expenses };
}
