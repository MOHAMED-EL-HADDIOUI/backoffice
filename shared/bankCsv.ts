export type BankCsvRow = {
  transactionDate: string;
  description: string;
  amount: string;
  category?: string;
  externalId?: string;
};

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function splitLine(line: string, separator: "," | ";") {
  const values: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"') {
      current += '"';
      index += 1;
      continue;
    }
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === separator && !quoted) {
      values.push(current.trim());
      current = "";
    } else current += char;
  }
  values.push(current.trim());
  return values;
}

function parseAmount(value: string) {
  const cleaned = value
    .replace(/[€$\s]/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const amount = Number(cleaned.replace(/[^\d.-]/g, ""));
  if (!Number.isFinite(amount))
    throw new Error(`Montant bancaire invalide : “${value}”.`);
  return String(amount);
}

function parseDate(value: string) {
  const trimmed = value.trim();
  const french = trimmed.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/);
  if (french) {
    const year = french[3].length === 2 ? `20${french[3]}` : french[3];
    return new Date(
      `${year}-${french[2].padStart(2, "0")}-${french[1].padStart(2, "0")}T12:00:00Z`
    ).toISOString();
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime()))
    throw new Error(`Date bancaire invalide : “${value}”.`);
  return date.toISOString();
}

export function parseBankCsv(raw: string): BankCsvRow[] {
  const lines = raw
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (lines.length < 2)
    throw new Error(
      "Le relevé doit contenir un en-tête et au moins une transaction."
    );
  const separator: "," | ";" =
    (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0)
      ? ";"
      : ",";
  const headers = splitLine(lines[0], separator).map(normalizeHeader);
  const find = (names: string[]) =>
    headers.findIndex(header => names.includes(header));
  const dateIndex = find([
    "date",
    "date operation",
    "date valeur",
    "transaction date",
  ]);
  const descriptionIndex = find([
    "description",
    "libelle",
    "libelle operation",
    "label",
    "memo",
  ]);
  const amountIndex = find(["amount", "montant", "debit", "credit"]);
  if (dateIndex < 0 || descriptionIndex < 0 || amountIndex < 0)
    throw new Error(
      "Colonnes requises introuvables : date, libellé/description et montant."
    );
  const categoryIndex = find(["category", "categorie", "catégorie"]);
  const externalIdIndex = find(["id", "reference", "ref", "externalid"]);
  return lines.slice(1).map((line, index) => {
    const values = splitLine(line, separator);
    const description = values[descriptionIndex]?.trim();
    if (!description)
      throw new Error(`Ligne ${index + 2} invalide : libellé manquant.`);
    return {
      transactionDate: parseDate(values[dateIndex] ?? ""),
      description,
      amount: parseAmount(values[amountIndex] ?? ""),
      category:
        categoryIndex >= 0
          ? values[categoryIndex]?.trim() || undefined
          : undefined,
      externalId:
        externalIdIndex >= 0
          ? values[externalIdIndex]?.trim() || undefined
          : undefined,
    };
  });
}
