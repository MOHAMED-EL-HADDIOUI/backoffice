import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getDirection,
  translate,
  type Direction,
  type Locale,
} from "@shared/i18n";
import { getStoredLocale } from "@shared/preferences";

interface LanguageContextValue {
  locale: Locale;
  direction: Direction;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);
const STORAGE_KEY = "locale";

function initialLocale(): Locale {
  if (typeof window === "undefined") return "fr";
  const queryLocale = new URLSearchParams(window.location.search).get("lang");
  return getStoredLocale(
    queryLocale ?? window.localStorage.getItem(STORAGE_KEY),
    navigator.language
  );
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const direction = getDirection(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
    document.documentElement.dataset.locale = locale;
    window.localStorage.setItem(STORAGE_KEY, locale);
  }, [direction, locale]);

  const setLocale = useCallback((next: Locale) => setLocaleState(next), []);
  const t = useCallback((key: string) => translate(key, locale), [locale]);
  const value = useMemo(
    () => ({ locale, direction, setLocale, t }),
    [direction, locale, setLocale, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context)
    throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
