import { describe, expect, it } from "vitest";
import {
  buildClientExportRows,
  buildClientPdfLines,
  toSafeSpreadsheetCell,
  type ClientExportColumn,
} from "./clientExport";

const columns: ClientExportColumn[] = [
  { key: "name", label: "Nom" },
  { key: "company", label: "Société" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Téléphone" },
  { key: "status", label: "Statut" },
];

describe("client export contracts", () => {
  it("normalizes whitespace without changing the filtered row set", () => {
    expect(
      buildClientExportRows([
        {
          id: 4,
          name: "  Acme  ",
          company: "  SAS ",
          email: " a@acme.test ",
          phone: " +33 ",
          status: " Actif ",
        },
      ])
    ).toEqual([
      {
        id: 4,
        name: "Acme",
        company: "SAS",
        email: "a@acme.test",
        phone: "+33",
        status: "Actif",
      },
    ]);
  });

  it("neutralizes spreadsheet formula prefixes", () => {
    expect(toSafeSpreadsheetCell('=HYPERLINK("https://example.test")')).toBe(
      '\'=HYPERLINK("https://example.test")'
    );
    expect(toSafeSpreadsheetCell("Client normal")).toBe("Client normal");
    expect(toSafeSpreadsheetCell(42)).toBe(42);
  });

  it("builds a stable PDF table including headers and filtered rows", () => {
    expect(
      buildClientPdfLines(
        [
          {
            id: 1,
            name: "Ada",
            company: "Studio",
            email: "ada@test",
            phone: "",
            status: "Actif",
          },
        ],
        columns
      )
    ).toEqual([
      ["Nom", "Société", "Email", "Téléphone", "Statut"],
      ["Ada", "Studio", "ada@test", "", "Actif"],
    ]);
  });
});
