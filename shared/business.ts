export type AccountingRow = { description: string; amount: number; category?: string | null };

export function detectTransactionAnomalies(rows: AccountingRow[]) {
  const anomalies: Array<{ kind: "duplicate" | "unusual_amount"; severity: "medium" | "high"; message: string }> = [];
  const seen = new Map<string, number>();
  for (const row of rows) {
    const key = `${row.description.trim().toLowerCase()}|${row.amount.toFixed(2)}`;
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 2) anomalies.push({ kind: "duplicate", severity: "high", message: `Transaction possiblement en doublon : ${row.description} (${row.amount.toFixed(2)} €)` });
    if (Math.abs(row.amount) >= 5000) anomalies.push({ kind: "unusual_amount", severity: "medium", message: `Montant inhabituel à vérifier : ${row.description} (${row.amount.toFixed(2)} €)` });
  }
  return anomalies;
}

export function calculateProfitAndLoss(rows: AccountingRow[]) {
  const revenue = rows.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.amount, 0);
  const expenses = rows.filter((row) => row.amount < 0).reduce((sum, row) => sum + Math.abs(row.amount), 0);
  return { revenue, expenses, net: revenue - expenses };
}
