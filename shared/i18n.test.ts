import { describe, expect, it } from "vitest";
import { getDirection, getLocale, translate } from "./i18n";

describe("i18n", () => {
  it("normalizes supported locales and falls back to French", () => {
    expect(getLocale("ar")).toBe("ar");
    expect(getLocale("en-US")).toBe("en");
    expect(getLocale("de")).toBe("fr");
  });

  it("returns RTL only for Arabic", () => {
    expect(getDirection("ar")).toBe("rtl");
    expect(getDirection("fr")).toBe("ltr");
    expect(getDirection("en")).toBe("ltr");
  });

  it("returns a translated label with a safe fallback", () => {
    expect(translate("settings", "en")).toBe("Settings");
    expect(translate("settings", "ar")).toBe("الإعدادات");
    expect(translate("missing-key", "fr")).toBe("missing-key");
  });

  it("provides localized settings copy for every supported locale", () => {
    expect(translate("accountTitle", "ar")).toBe("الحساب والاتصال");
    expect(translate("appearanceTitle", "en")).toBe("Appearance");
    expect(translate("localPreferences", "fr")).toContain("navigateur");
  });
});
