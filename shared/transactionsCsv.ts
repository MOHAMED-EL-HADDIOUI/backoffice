import { toSafeSpreadsheetCell } from "./clientExport";

export type TransactionExportInput = {
  description: string;
  amount: string | number;
  transactionDate: Date | string;
  category?: string | null;
  source?: string | null;
};

export type TransactionExportRow = {
  date: string;
  description: string;
  category: string;
  amount: number;
  source: string;
};

export type TransactionExportColumn = {
  key: keyof TransactionExportRow;
  label: string;
};

export function buildTransactionExportRows(
  rows: TransactionExportInput[]
): TransactionExportRow[] {
  return rows.map(row => ({
    date: new Date(row.transactionDate).toISOString().slice(0, 10),
    description: row.description.trim(),
    category: (row.category ?? "").trim(),
    amount: Number(row.amount),
    source: row.source ?? "manual",
  }));
}

function csvCell(value: string | number): string {
  const text = String(toSafeSpreadsheetCell(value));
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Builds an Excel-friendly CSV: UTF-8 BOM prefix, CRLF line endings,
 * RFC 4180 quoting, and formula-injection neutralization on every cell.
 */
export function buildTransactionCsv(
  rows: TransactionExportRow[],
  columns: TransactionExportColumn[]
): string {
  const lines = [
    columns.map(column => csvCell(column.label)).join(","),
    ...rows.map(row =>
      columns.map(column => csvCell(row[column.key])).join(",")
    ),
  ];
  // Leading BOM so Excel opens the file as UTF-8.
  return "﻿" + lines.join("\r\n") + "\r\n";
}
