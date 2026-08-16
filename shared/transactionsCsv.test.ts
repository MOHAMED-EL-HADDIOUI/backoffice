import { describe, expect, it } from "vitest";
import {
  buildTransactionCsv,
  buildTransactionExportRows,
  type TransactionExportColumn,
} from "./transactionsCsv";

const columns: TransactionExportColumn[] = [
  { key: "date", label: "Date" },
  { key: "description", label: "Libellé" },
  { key: "category", label: "Catégorie" },
  { key: "amount", label: "Montant" },
  { key: "source", label: "Source" },
];

describe("transaction export contracts", () => {
  it("normalizes dates to ISO, trims text, and defaults the source", () => {
    expect(
      buildTransactionExportRows([
        {
          description: "  Boulangerie Dupont  ",
          amount: "12.50",
          transactionDate: new Date("2026-08-01T09:30:00Z"),
          category: "  Alimentation ",
          source: null,
        },
        {
          description: "Virement client",
          amount: 1500,
          transactionDate: "2026-07-15T00:00:00Z",
          category: undefined,
          source: "csv",
        },
      ])
    ).toEqual([
      {
        date: "2026-08-01",
        description: "Boulangerie Dupont",
        category: "Alimentation",
        amount: 12.5,
        source: "manual",
      },
      {
        date: "2026-07-15",
        description: "Virement client",
        category: "",
        amount: 1500,
        source: "csv",
      },
    ]);
  });

  it("emits a BOM, CRLF endings, header first, and one line per row", () => {
    const csv = buildTransactionCsv(
      [
        {
          date: "2026-08-01",
          description: "Café",
          category: "Alimentation",
          amount: -4.2,
          source: "csv",
        },
      ],
      columns
    );
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.replace(/^﻿/, "").split("\r\n");
    expect(lines).toHaveLength(3); // header + 1 row + trailing empty line
    expect(lines[0]).toBe("Date,Libellé,Catégorie,Montant,Source");
    expect(lines[1]).toBe("2026-08-01,Café,Alimentation,-4.2,csv");
    expect(lines[2]).toBe("");
  });

  it("neutralizes formula injection and quotes risky cells", () => {
    const csv = buildTransactionCsv(
      [
        {
          date: "2026-08-01",
          description: "=SUM(A1:A2)",
          category: 'Dit "promo", urgent',
          amount: 10,
          source: "manual",
        },
      ],
      columns
    );
    const row = csv.replace(/^﻿/, "").split("\r\n")[1];
    expect(row).toContain("'=SUM(A1:A2)");
    expect(row).toContain('"Dit ""promo"", urgent"');
  });
});
