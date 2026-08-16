import { describe, expect, it } from "vitest";
import { parseBankCsv } from "./bankCsv";

describe("parseBankCsv", () => {
  it("détecte le point-virgule, le BOM et les montants français", () => {
    const rows = parseBankCsv(
      "\uFEFFDate;Libellé;Montant;Catégorie\n24/06/2026;Virement client;1.234,56;Ventes"
    );
    expect(rows).toEqual([
      {
        transactionDate: "2026-06-24T12:00:00.000Z",
        description: "Virement client",
        amount: "1234.56",
        category: "Ventes",
        externalId: undefined,
      },
    ]);
  });

  it("supporte les virgules dans une description entre guillemets", () => {
    const rows = parseBankCsv(
      'date,description,amount\n2026-06-24,"Abonnement, logiciel",-89.50'
    );
    expect(rows[0]).toMatchObject({
      description: "Abonnement, logiciel",
      amount: "-89.5",
    });
  });

  it("signale les colonnes bancaires manquantes", () => {
    expect(() => parseBankCsv("date;libelle\n24/06/2026;Virement")).toThrow(
      "Colonnes requises"
    );
  });
});
