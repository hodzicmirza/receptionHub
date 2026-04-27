// Mock in-memory data store. Swap for real axios when VITE_API_URL is live.
import { Soba, StatusSobe, TipSobe } from "@/types/soba.types";
import { RecepcionerDto } from "@/types/recepcioner.types";
import { NacinRezervacije, RezervacijaDto, StatusRezervacije } from "@/types/rezervacija.types";

const nowISO = () => new Date().toISOString();
const daysFromNow = (d: number) => {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().slice(0, 10);
};

export const mockSobe: Soba[] = Array.from({ length: 18 }).map((_, i) => {
  const statuses = [StatusSobe.Slobodna, StatusSobe.Zauzeta, StatusSobe.Rezervisana, StatusSobe.Ciscenje, StatusSobe.Slobodna, StatusSobe.Slobodna];
  const tipovi = [TipSobe.Standard, TipSobe.Superior, TipSobe.Deluxe, TipSobe.Apartman, TipSobe.Studios];
  const tip = tipovi[i % tipovi.length];
  const priceByTip = { [TipSobe.Standard]: 80, [TipSobe.Superior]: 120, [TipSobe.Deluxe]: 180, [TipSobe.Apartman]: 250, [TipSobe.Studios]: 150 };
  return {
    idSobe: i + 1,
    brojSobe: `${100 + i + 1}`,
    tipSobe: tip,
    maksimalnoGostiju: tip === TipSobe.Apartman ? 4 : 2,
    brojKreveta: tip === TipSobe.Apartman ? 3 : 2,
    brojBracnihKreveta: tip === TipSobe.Apartman ? 1 : 1,
    brojOdvojenihKreveta: 0,
    imaDodatniKrevet: i % 3 === 0,
    cijenaPoNociBAM: priceByTip[tip],
    kratkiOpis: "Udobna soba sa svim potrebnim sadržajima",
    opis: "Prostrana, moderno opremljena soba sa prirodnim svjetlom, ergonomskim radnim stolom i luksuznom kupaonicom.",
    imaTv: true,
    imaKlimu: true,
    imaMiniBar: tip !== TipSobe.Standard,
    imaPogledNaGrad: i % 2 === 0,
    imaWiFi: true,
    imaRadniSto: true,
    imaFen: true,
    imaPeglu: i % 2 === 0,
    imaKupatilo: true,
    imaTus: true,
    status: statuses[i % statuses.length],
    vrijemeKreiranja: nowISO(),
    brojAktivnihRezervacija: (i % 3),
  };
});

export const mockRecepcioneri: RecepcionerDto[] = [
  { idRecepcionera: 1, ime: "Admin", prezime: "Korisnik", korisnickoIme: "admin", email: "admin@hotel.ba", brojTelefona: "+387 61 111 222", pozicija: "Admin", aktivan: true, datumKreiranjaRacuna: nowISO(), posljednjiLogin: nowISO() },
  { idRecepcionera: 2, ime: "Amina", prezime: "Hadžić", korisnickoIme: "amina", email: "amina@hotel.ba", brojTelefona: "+387 62 345 678", pozicija: "Recepcioner", aktivan: true, datumKreiranjaRacuna: nowISO() },
  { idRecepcionera: 3, ime: "Emir", prezime: "Selimović", korisnickoIme: "emir", email: "emir@hotel.ba", brojTelefona: "+387 63 222 333", pozicija: "Supervizor", aktivan: true, datumKreiranjaRacuna: nowISO() },
  { idRecepcionera: 4, ime: "Lejla", prezime: "Kovač", korisnickoIme: "lejla", email: "lejla@hotel.ba", pozicija: "Menadzer", aktivan: true, datumKreiranjaRacuna: nowISO() },
  { idRecepcionera: 5, ime: "Marko", prezime: "Jovanović", korisnickoIme: "marko", email: "marko@hotel.ba", pozicija: "Recepcioner", aktivan: false, datumKreiranjaRacuna: nowISO() },
];

const gosti = [
  "Ivan Perić", "Ana Marić", "John Smith", "Maria Garcia", "Lukas Müller",
  "Sofia Rossi", "Kenan Behram", "Dženana Omerović", "Tarik Bašić", "Elena Novak",
];

export const mockRezervacije: RezervacijaDto[] = Array.from({ length: 14 }).map((_, i) => {
  const soba = mockSobe[i % mockSobe.length];
  const dDol = daysFromNow(i - 5);
  const nights = 1 + (i % 5);
  const dOdl = daysFromNow(i - 5 + nights);
  const status = [StatusRezervacije.Potvrdjena, StatusRezervacije.NaCekanju, StatusRezervacije.Zavrsena, StatusRezervacije.Potvrdjena, StatusRezervacije.Otkazana][i % 5];
  return {
    idRezervacije: i + 1,
    brojRezervacije: `RZV-${2025}-${String(i + 1).padStart(4, "0")}`,
    sobaId: soba.idSobe,
    brojSobe: soba.brojSobe,
    recepcionerId: 2,
    imeRecepcionera: "Amina Hadžić",
    datumDolaska: dDol,
    datumOdlaska: dOdl,
    brojNocenja: nights,
    brojOdraslih: 1 + (i % 3),
    brojDjece: i % 2,
    ukupnoGostiju: 1 + (i % 3) + (i % 2),
    cijenaPoNoci: soba.cijenaPoNociBAM,
    popust: i % 4 === 0 ? 10 : 0,
    ukupnaCijena: soba.cijenaPoNociBAM * nights * (i % 4 === 0 ? 0.9 : 1),
    nacinRezervacije: [NacinRezervacije.Direktno, NacinRezervacije.Booking, NacinRezervacije.Email, NacinRezervacije.AirBnB][i % 4],
    status,
    imeGlavnogGosta: gosti[i % gosti.length],
    vrijemeKreiranja: nowISO(),
  };
});
