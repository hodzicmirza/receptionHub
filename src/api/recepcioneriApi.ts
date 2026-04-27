import { api } from "./api";
import { mockRecepcioneri } from "./mockData";
import { KreirajRecepcioneraDto, RecepcionerDto, UpdateRecepcioneraDto } from "@/types/recepcioner.types";

let data = [...mockRecepcioneri];
let nextId = data.length + 1;

export const recepcioneriApi = {
  getAll: () => api.request(async () => [...data]),
  create: (dto: KreirajRecepcioneraDto) =>
    api.request(async () => {
      const r: RecepcionerDto = {
        idRecepcionera: nextId++,
        ime: dto.ime,
        prezime: dto.prezime,
        korisnickoIme: dto.korisnickoIme,
        email: dto.email,
        brojTelefona: dto.brojTelefona,
        pozicija: dto.pozicija,
        aktivan: true,
        datumKreiranjaRacuna: new Date().toISOString(),
        napomena: dto.napomena,
        slikaProfila: dto.slikaProfila,
      };
      data = [r, ...data];
      return r;
    }),
  update: (id: number, dto: UpdateRecepcioneraDto) =>
    api.request(async () => {
      data = data.map((r) => (r.idRecepcionera === id ? { ...r, ...dto } : r));
      return data.find((r) => r.idRecepcionera === id)!;
    }),
  remove: (id: number) =>
    api.request(async () => {
      data = data.filter((r) => r.idRecepcionera !== id);
      return { ok: true };
    }),
  toggle: (id: number) =>
    api.request(async () => {
      data = data.map((r) => (r.idRecepcionera === id ? { ...r, aktivan: !r.aktivan } : r));
      return data.find((r) => r.idRecepcionera === id)!;
    }),
};
