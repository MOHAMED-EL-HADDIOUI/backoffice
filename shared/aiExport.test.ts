import { describe, expect, it } from "vitest";
import { buildTextExport, buildPdfExport } from "./aiExport";

describe("AI exports", () => {
  it("builds a readable text transcript without system messages", () => {
    const result = buildTextExport([
      { role: "system", content: "hidden" },
      { role: "user", content: "Bonjour" },
      { role: "assistant", content: "Voici le résultat." },
    ]);

    expect(result).toContain("Utilisateur\nBonjour");
    expect(result).toContain("Assistant\nVoici le résultat.");
    expect(result).not.toContain("hidden");
  });

  it("builds a valid PDF document containing the transcript text", () => {
    const result = buildPdfExport([
      { role: "assistant", content: "Résultat IA" },
    ]);
    const decoded = new TextDecoder("latin1").decode(result);

    expect(decoded.startsWith("%PDF-1.4")).toBe(true);
    expect(decoded).toContain("/Title (SMB Back Office - AI Export)");
    expect(decoded).toContain("/Lang (fr-FR)");
    expect(decoded).toContain("Résultat IA");
    expect(decoded).toContain("%%EOF");
  });
});
