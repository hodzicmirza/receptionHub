import { api } from "./api";
import { mockRezervacije, mockSobe } from "./mockData";
import { AzurirajRezervacijuDto, KreirajRezervacijuDto, RezervacijaDto, StatusRezervacije } from "@/types/rezervacija.types";

let data = [...mockRezervacije];
let nextId = data.length + 1;

const nightsBetween = (a: string, b: string) => {
  const d1 = new Date(a).getTime();
  const d2 = new Date(b).getTime();
  return Math.max(1, Math.round((d2 - d1) / 86400000));
};

export const rezervacijeApi = {
  getAll: () => api.request(async () => [...data]),
  getById: (id: number) =>
    api.request(async () => {
      const r = data.find((x) => x.idRezervacije === id);
      if (!r) throw new Error("Rezervacija nije pronađena");
      return r;
    }),
  create: (dto: KreirajRezervacijuDto) =>
    api.request(async () => {
      const soba = mockSobe.find((s) => s.idSobe === dto.sobaId);
      const nights = nightsBetween(dto.datumDolaska, dto.datumOdlaska);
      const popust = dto.popust || 0;
      const ukupno = dto.cijenaPoNoci * nights * (1 - popust / 100);
      const r: RezervacijaDto = {
        idRezervacije: nextId,
        brojRezervacije: `RZV-2025-${String(nextId).padStart(4, "0")}`,
        sobaId: dto.sobaId,
        brojSobe: soba?.brojSobe,
        recepcionerId: 1,
        imeRecepcionera: "Admin Korisnik",
        datumDolaska: dto.datumDolaska,
        datumOdlaska: dto.datumOdlaska,
        brojNocenja: nights,
        brojOdraslih: dto.brojOdraslih,
        brojDjece: dto.brojDjece || 0,
        ukupnoGostiju: dto.brojOdraslih + (dto.brojDjece || 0),
        cijenaPoNoci: dto.cijenaPoNoci,
        popust,
        ukupnaCijena: ukupno,
        nacinRezervacije: dto.nacinRezervacije,
        status: StatusRezervacije.Potvrdjena,
        zahtjevi: dto.zahtjevi,
        napomena: dto.napomena,
        imeGlavnogGosta: dto.imeGlavnogGosta,
        vrijemeKreiranja: new Date().toISOString(),
      };
      nextId++;
      data = [r, ...data];
      return r;
    }),
  update: (id: number, dto: AzurirajRezervacijuDto) =>
    api.request(async () => {
      data = data.map((r) => (r.idRezervacije === id ? { ...r, ...dto } : r));
      return data.find((r) => r.idRezervacije === id)!;
    }),
  updateStatus: (id: number, status: StatusRezervacije) =>
    api.request(async () => {
      data = data.map((r) => (r.idRezervacije === id ? { ...r, status } : r));
      return data.find((r) => r.idRezervacije === id)!;
    }),
  remove: (id: number) =>
    api.request(async () => {
      data = data.filter((r) => r.idRezervacije !== id);
      return { ok: true };
    }),
};
