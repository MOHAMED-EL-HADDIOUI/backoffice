import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const homeSource = readFileSync(
  new URL("../client/src/pages/Home.tsx", import.meta.url),
  "utf8"
);

describe("Excel export dependency boundary", () => {
  it("uses ExcelJS for browser workbook generation and does not import the vulnerable xlsx package", () => {
    expect(homeSource).toContain('import("exceljs")');
    expect(homeSource).not.toContain('import("xlsx")');
    expect(homeSource).not.toMatch(/from\s+["']xlsx["']/);
  });

  it("keeps spreadsheet formula neutralization in the export path", () => {
    expect(homeSource).toContain("toSafeSpreadsheetCell");
  });
});
