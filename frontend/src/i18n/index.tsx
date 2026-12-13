import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dictionaries, BsDictionary } from "./dictionary";
import { Language, Paths } from "./types";

export type { Language } from "./types";
export type TranslationKey = Paths<BsDictionary>;
type Values = Record<string, string | number | null | undefined>;

const STORAGE_KEY = "language";

const initialLanguage = (): Language => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "bs" || saved === "en") return saved;
  const browser = (navigator.language || "bs").toLowerCase();
  return /^(bs|hr|sr|sh|me)/.test(browser) ? "bs" : "en";
};

// Module-level value: allows translation outside React components (toasts, axios)
let current: Language = initialLanguage();

export const getLanguage = (): Language => current;
export const getLocale = (j: Language = current) => (j === "en" ? "en-GB" : "bs-BA");

const find = (j: Language, translationKey: string): string | undefined => {
  let node: unknown = dictionaries[j];
  for (const part of translationKey.split(".")) {
    if (node && typeof node === "object") node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
};

/** Translates a key into the current language; {name} in the text is replaced with the value from `values`. */
export function t(translationKey: TranslationKey, values?: Values): string {
  const text = find(current, translationKey) ?? find("bs", translationKey) ?? translationKey;
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ""));
}

/** Translation for dynamic keys (e.g. a status from the API); returns `fallback` if the key does not exist. */
export function tDynamic(translationKey: string, fallback = ""): string {
  return find(current, translationKey) ?? find("bs", translationKey) ?? fallback;
}

export const formatDate = (date?: string | Date | null, options?: Intl.DateTimeFormatOptions) => {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString(getLocale(), options ?? { day: "2-digit", month: "2-digit", year: "numeric" });
};

export const formatTime = (date: string | Date) =>
  new Date(date).toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" });

export const formatNumber = (number: number, decimals = 0) =>
  number.toLocaleString(getLocale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const formatMoney = (amount: number | null | undefined, decimals = 2) =>
  `${formatNumber(amount ?? 0, decimals)} ${t("common.currency")}`;

interface I18nContext {
  language: Language;
  setLanguage: (j: Language) => void;
  t: typeof t;
  locale: string;
}

const Context = createContext<I18nContext | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(current);

  const setLanguage = useCallback((j: Language) => {
    current = j;
    localStorage.setItem(STORAGE_KEY, j);
    setLanguageState(j);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t, locale: getLocale(language) }), [language, setLanguage]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
