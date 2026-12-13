import { opste, layout, statusi, greske } from "./sekcije/opste";
import { login, dashboard, poruke } from "./sekcije/pocetna";
import { rezervacije } from "./sekcije/rezervacije";
import { gostPolja, novaRezervacija } from "./sekcije/novaRezervacija";
import { sobe } from "./sekcije/sobe";
import { gosti } from "./sekcije/gosti";
import { osoblje } from "./sekcije/osoblje";
import { profil } from "./sekcije/profil";
import { postavke } from "./sekcije/postavke";

// Svaka sekcija ima bs i en verziju; ovdje se slažu u jedan rječnik po jeziku.
const sekcije = { opste, layout, statusi, greske, login, dashboard, poruke, rezervacije, gostPolja, novaRezervacija, sobe, gosti, osoblje, profil, postavke };

type Sekcije = typeof sekcije;
export type BsRjecnik = { [K in keyof Sekcije]: Sekcije[K]["bs"] };

const izdvoji = <J extends "bs" | "en">(jezik: J) =>
  Object.fromEntries(Object.entries(sekcije).map(([k, v]) => [k, v[jezik]]));

export const rjecnici = {
  bs: izdvoji("bs") as BsRjecnik,
  en: izdvoji("en") as BsRjecnik,
};
