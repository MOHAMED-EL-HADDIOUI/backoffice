import { describe, expect, it } from "vitest";
import { getStoredLocale, getStoredTheme, type ThemePreference } from "./preferences";

describe("user preferences", () => {
  it("accepts only supported theme values and falls back safely", () => {
    expect(getStoredTheme("dark", "system")).toBe("dark");
    expect(getStoredTheme("unknown", "system")).toBe("system");
    expect(getStoredTheme(null, "light" as ThemePreference)).toBe("light");
  });

  it("normalizes locale storage and browser language", () => {
    expect(getStoredLocale("ar", "fr-FR")).toBe("ar");
    expect(getStoredLocale("invalid", "en-US")).toBe("en");
    expect(getStoredLocale(null, "fr-CA")).toBe("fr");
  });
});


  it("preserves each supported persisted theme preference", () => {
    for (const preference of ["light", "dark", "system"] as const) {
      expect(getStoredTheme(preference, "light")).toBe(preference);
    }
  });
