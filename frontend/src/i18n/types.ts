export type Language = "bs" | "en";

/** Same structure as the Bosnian dictionary, but with plain string values (for the English translation). */
export type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };

/** All paths to texts, e.g. "nav.dashboard". */
export type Paths<T, P extends string = ""> = {
  [K in keyof T & (string | number)]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & (string | number)];

/**
 * Defines a translation section: Bosnian and English side by side.
 * TypeScript reports an error if the English version is missing a key.
 */
export function section<const T>(bs: T, en: NoInfer<Shape<T>>): { bs: T; en: Shape<T> } {
  return { bs, en };
}
