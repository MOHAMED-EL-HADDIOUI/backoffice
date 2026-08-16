export type ClientExportRow = {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: string;
};

export type ClientExportColumn = {
  key: keyof ClientExportRow;
  label: string;
};

export function buildClientExportRows(
  rows: ClientExportRow[]
): ClientExportRow[] {
  return rows.map(row => ({
    id: row.id,
    name: row.name.trim(),
    company: row.company.trim(),
    email: row.email.trim(),
    phone: row.phone.trim(),
    status: row.status.trim(),
  }));
}

export function toSafeSpreadsheetCell(value: string | number): string | number {
  if (typeof value === "number") return value;
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

export function buildClientPdfLines(
  rows: ClientExportRow[],
  labels: ClientExportColumn[]
): string[][] {
  return [
    labels.map(label => label.label),
    ...rows.map(row => labels.map(label => String(row[label.key] ?? ""))),
  ];
}
