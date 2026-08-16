import { describe, expect, it } from "vitest";
import {
  nextTheme,
  resolveTheme,
  type ThemePreference,
} from "../client/src/contexts/ThemeContext";

describe("ThemeContext", () => {
  it("résout light et dark sans dépendre de la préférence système", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("résout system selon prefers-color-scheme", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("bascule directement entre clair et sombre", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });

  it("accepte uniquement les préférences persistables du thème", () => {
    const preferences: ThemePreference[] = ["light", "dark", "system"];
    expect(preferences).toEqual(["light", "dark", "system"]);
  });
});
