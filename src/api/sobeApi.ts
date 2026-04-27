import { api } from "./api";
import { mockSobe } from "./mockData";
import { AzurirajSobuDto, KreirajSobuDto, Soba, StatusSobe } from "@/types/soba.types";

let data = [...mockSobe];
let nextId = data.length + 1;

export const sobeApi = {
  getAll: () => api.request(async () => [...data]),
  getById: (id: number) =>
    api.request(async () => {
      const s = data.find((x) => x.idSobe === id);
      if (!s) throw new Error("Soba nije pronađena");
      return s;
    }),
  create: (dto: KreirajSobuDto) =>
    api.request(async () => {
      const soba: Soba = {
        idSobe: nextId++,
        brojSobe: dto.brojSobe,
        tipSobe: dto.tipSobe,
        maksimalnoGostiju: dto.maksimalnoGostiju,
        brojKreveta: dto.brojKreveta,
        brojBracnihKreveta: dto.brojBracnihKreveta,
        brojOdvojenihKreveta: dto.brojOdvojenihKreveta,
        imaDodatniKrevet: !!dto.imaDodatniKrevet,
        cijenaPoNociBAM: dto.cijenaPoNociBAM,
        opis: dto.opis,
        kratkiOpis: dto.kratkiOpis,
        imaTv: !!dto.imaTv,
        imaKlimu: !!dto.imaKlimu,
        imaMiniBar: !!dto.imaMiniBar,
        imaPogledNaGrad: !!dto.imaPogledNaGrad,
        imaWiFi: !!dto.imaWiFi,
        imaRadniSto: !!dto.imaRadniSto,
        imaFen: !!dto.imaFen,
        imaPeglu: !!dto.imaPeglu,
        imaKupatilo: !!dto.imaKupatilo,
        imaTus: !!dto.imaTus,
        status: StatusSobe.Slobodna,
        napomena: dto.napomena,
        vrijemeKreiranja: new Date().toISOString(),
        brojAktivnihRezervacija: 0,
      };
      data = [soba, ...data];
      return soba;
    }),
  update: (id: number, dto: AzurirajSobuDto) =>
    api.request(async () => {
      data = data.map((s) => (s.idSobe === id ? { ...s, ...dto, vrijemeAzuriranja: new Date().toISOString() } : s));
      return data.find((s) => s.idSobe === id)!;
    }),
  remove: (id: number) =>
    api.request(async () => {
      data = data.filter((s) => s.idSobe !== id);
      return { ok: true };
    }),
  updateStatus: (id: number, status: StatusSobe) =>
    api.request(async () => {
      data = data.map((s) => (s.idSobe === id ? { ...s, status } : s));
      return data.find((s) => s.idSobe === id)!;
    }),
};
