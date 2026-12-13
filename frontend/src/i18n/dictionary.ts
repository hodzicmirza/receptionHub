import { common, layout, statuses, errors } from "./sections/common";
import { login, dashboard, messages } from "./sections/home";
import { reservations } from "./sections/reservations";
import { guestFields, newReservation } from "./sections/newReservation";
import { rooms } from "./sections/rooms";
import { guests } from "./sections/guests";
import { staff } from "./sections/staff";
import { profile } from "./sections/profile";
import { settings } from "./sections/settings";
import { capture } from "./sections/capture";

// Each section has a bs and an en version; here they are combined into one dictionary per language.
const sections = { common, layout, statuses, errors, login, dashboard, messages, reservations, guestFields, newReservation, rooms, guests, staff, profile, settings, capture };

type Sections = typeof sections;
export type BsDictionary = { [K in keyof Sections]: Sections[K]["bs"] };

const extract = <J extends "bs" | "en">(language: J) =>
  Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, v[language]]));

export const dictionaries = {
  bs: extract("bs") as BsDictionary,
  en: extract("en") as BsDictionary,
};
