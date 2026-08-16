import type { Locale } from "./i18n";

export type ThemePreference = "light" | "dark" | "system";

export function getStoredTheme(
  value: string | null,
  fallback: ThemePreference = "system"
): ThemePreference {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : fallback;
}

export function getStoredLocale(
  value: string | null,
  browserLanguage = "fr"
): Locale {
  if (value === "fr" || value === "en" || value === "ar") return value;
  const normalized = browserLanguage.toLowerCase();
  if (normalized.startsWith("ar")) return "ar";
  if (normalized.startsWith("en")) return "en";
  return "fr";
}
