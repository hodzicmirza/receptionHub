import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { rjecnici, BsRjecnik } from "./rjecnik";
import { Jezik, Putanje } from "./tipovi";

export type { Jezik } from "./tipovi";
export type Kljuc = Putanje<BsRjecnik>;
type Vrijednosti = Record<string, string | number | null | undefined>;

const KLJUC_STORAGE = "jezik";

const pocetniJezik = (): Jezik => {
  const sacuvan = localStorage.getItem(KLJUC_STORAGE);
  if (sacuvan === "bs" || sacuvan === "en") return sacuvan;
  const pregledac = (navigator.language || "bs").toLowerCase();
  return /^(bs|hr|sr|sh|me)/.test(pregledac) ? "bs" : "en";
};

// Modulska vrijednost: omogućava prevod i izvan React komponenti (toast poruke, axios)
let trenutni: Jezik = pocetniJezik();

export const dajJezik = (): Jezik => trenutni;
export const dajLocale = (j: Jezik = trenutni) => (j === "en" ? "en-GB" : "bs-BA");

const pronadji = (j: Jezik, kljuc: string): string | undefined => {
  let cvor: unknown = rjecnici[j];
  for (const dio of kljuc.split(".")) {
    if (cvor && typeof cvor === "object") cvor = (cvor as Record<string, unknown>)[dio];
    else return undefined;
  }
  return typeof cvor === "string" ? cvor : undefined;
};

/** Prevodi ključ na trenutni jezik; {ime} u tekstu se zamjenjuje vrijednošću iz `vrijednosti`. */
export function t(kljuc: Kljuc, vrijednosti?: Vrijednosti): string {
  const tekst = pronadji(trenutni, kljuc) ?? pronadji("bs", kljuc) ?? kljuc;
  if (!vrijednosti) return tekst;
  return tekst.replace(/\{(\w+)\}/g, (_, ime) => String(vrijednosti[ime] ?? ""));
}

/** Prevod za dinamičke ključeve (npr. status iz API-ja); vraća `rezerva` ako ključ ne postoji. */
export function tDinamicki(kljuc: string, rezerva = ""): string {
  return pronadji(trenutni, kljuc) ?? pronadji("bs", kljuc) ?? rezerva;
}

export const formatDatum = (datum?: string | Date | null, opcije?: Intl.DateTimeFormatOptions) => {
  if (!datum) return "—";
  const d = typeof datum === "string" ? new Date(datum) : datum;
  if (isNaN(d.getTime())) return String(datum);
  return d.toLocaleDateString(dajLocale(), opcije ?? { day: "2-digit", month: "2-digit", year: "numeric" });
};

export const formatVrijeme = (datum: string | Date) =>
  new Date(datum).toLocaleTimeString(dajLocale(), { hour: "2-digit", minute: "2-digit" });

export const formatBroj = (broj: number, decimale = 0) =>
  broj.toLocaleString(dajLocale(), { minimumFractionDigits: decimale, maximumFractionDigits: decimale });

export const formatNovac = (iznos: number | null | undefined, decimale = 2) =>
  `${formatBroj(iznos ?? 0, decimale)} ${t("opste.valuta")}`;

interface I18nKontekst {
  jezik: Jezik;
  setJezik: (j: Jezik) => void;
  t: typeof t;
  locale: string;
}

const Kontekst = createContext<I18nKontekst | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [jezik, setJezikState] = useState<Jezik>(trenutni);

  const setJezik = useCallback((j: Jezik) => {
    trenutni = j;
    localStorage.setItem(KLJUC_STORAGE, j);
    setJezikState(j);
  }, []);

  useEffect(() => {
    document.documentElement.lang = jezik;
  }, [jezik]);

  const vrijednost = useMemo(() => ({ jezik, setJezik, t, locale: dajLocale(jezik) }), [jezik, setJezik]);
  return <Kontekst.Provider value={vrijednost}>{children}</Kontekst.Provider>;
}

export function useI18n() {
  const ctx = useContext(Kontekst);
  if (!ctx) throw new Error("useI18n mora biti unutar I18nProvider");
  return ctx;
}
