export type Jezik = "bs" | "en";

/** Ista struktura kao bosanski rječnik, ali sa običnim string vrijednostima (za engleski prevod). */
export type Oblik<T> = { [K in keyof T]: T[K] extends string ? string : Oblik<T[K]> };

/** Sve putanje do tekstova, npr. "nav.dashboard". */
export type Putanje<T, P extends string = ""> = {
  [K in keyof T & (string | number)]: T[K] extends string ? `${P}${K}` : Putanje<T[K], `${P}${K}.`>;
}[keyof T & (string | number)];

/**
 * Definiše sekciju prevoda: bosanski i engleski jedan pored drugog.
 * TypeScript javlja grešku ako engleskom nedostaje neki ključ.
 */
export function sekcija<const T>(bs: T, en: NoInfer<Oblik<T>>): { bs: T; en: Oblik<T> } {
  return { bs, en };
}
