export enum NacinRezervacije {
  Direktno = 0,
  Telefonski = 1,
  Email = 2,
  Booking = 3,
  Expedia = 4,
  Agoda = 5,
  AirBnB = 6,
}

export enum StatusRezervacije {
  Potvrdjena = 0,
  NaCekanju = 1,
  Otkazana = 2,
  Zavrsena = 3,
  NijeSePojavio = 4,
}

export interface RezervacijaGostDto {
  id: number;
  rezervacijaId: number;
  gostId: number;
  imeGosta?: string;
  prezimeGosta?: string;
  nazivFirme?: string;
  jeGlavniGost: boolean;
  posebneNapomene?: string;
  brojRezervacije?: string;
}

export interface RezervacijaDto {
  idRezervacije: number;
  brojRezervacije?: string;
  sobaId: number;
  brojSobe?: string;
  recepcionerId: number;
  imeRecepcionera?: string;
  datumDolaska: string;
  datumOdlaska: string;
  brojNocenja: number;
  brojOdraslih: number;
  brojDjece: number;
  ukupnoGostiju: number;
  cijenaPoNoci: number;
  popust?: number;
  ukupnaCijena: number;
  nacinRezervacije: NacinRezervacije;
  eksterniBrojRezervacije?: string;
  status: StatusRezervacije;
  zahtjevi?: string;
  napomena?: string;
  vrijemeKreiranja: string;
  gosti?: RezervacijaGostDto[];
  imeGlavnogGosta?: string;
}

export interface KreirajRezervacijuDto {
  sobaId: number;
  datumDolaska: string;
  datumOdlaska: string;
  brojOdraslih: number;
  brojDjece?: number;
  cijenaPoNoci: number;
  popust?: number;
  nacinRezervacije: NacinRezervacije;
  eksterniBrojRezervacije?: string;
  zahtjevi?: string;
  napomena?: string;
  imeGlavnogGosta?: string;
  emailGosta?: string;
  telefonGosta?: string;
}

export interface AzurirajRezervacijuDto {
  sobaId?: number;
  datumDolaska?: string;
  datumOdlaska?: string;
  brojOdraslih?: number;
  brojDjece?: number;
  cijenaPoNoci?: number;
  popust?: number;
  nacinRezervacije?: NacinRezervacije;
  status?: StatusRezervacije;
  zahtjevi?: string;
  napomena?: string;
}

export const StatusRezervacijeLabel: Record<StatusRezervacije, string> = {
  [StatusRezervacije.Potvrdjena]: "Potvrđena",
  [StatusRezervacije.NaCekanju]: "Na čekanju",
  [StatusRezervacije.Otkazana]: "Otkazana",
  [StatusRezervacije.Zavrsena]: "Završena",
  [StatusRezervacije.NijeSePojavio]: "Nije se pojavio",
};

export const NacinRezervacijeLabel: Record<NacinRezervacije, string> = {
  [NacinRezervacije.Direktno]: "Direktno",
  [NacinRezervacije.Telefonski]: "Telefonski",
  [NacinRezervacije.Email]: "Email",
  [NacinRezervacije.Booking]: "Booking",
  [NacinRezervacije.Expedia]: "Expedia",
  [NacinRezervacije.Agoda]: "Agoda",
  [NacinRezervacije.AirBnB]: "AirBnB",
};
