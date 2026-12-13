// ========== ENUMI ==========

export enum NacinRezervacije {
  Direktno = 1,
  Telefon = 2,
  Email = 3,
  BookingCom = 4,
}

// Moraju se poklapati s backendom: Potvrdjena=1, Prijavljena=2, Odjavljena=3, Otkazana=4, NijeSePojavio=5
export enum StatusRezervacije {
  Potvrdjena = 1,
  Prijavljena = 2,
  Odjavljena = 3,
  Otkazana = 4,
  NijeSePojavio = 5
}

// ========== INTERFEJSI ==========

export interface RezervacijaDto {
  idRezervacije: number;
  brojRezervacije?: string;
  sobaId: number;
  brojSobe?: string;
  recepcionerId: number;
  imeRecepcionera?: string;
  datumDolaska: string; // ISO date string
  datumOdlaska: string; // ISO date string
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
  slikaDokumenta?: string;
  vrijemeKreiranja: string; // ISO datetime string
  gosti?: RezervacijaGostDto[];
}

export interface KratkiPregledRezervacijeDto {
  idRezervacije: number;
  brojRezervacije?: string;
  sobaId?: number;
  brojSobe?: string;
  datumDolaska: string;
  datumOdlaska: string;
  brojNocenja: number;
  ukupnoGostiju: number;
  ukupnaCijena: number;
  status: StatusRezervacije;
  nacinRezervacije?: NacinRezervacije;
  imeGlavnogGosta?: string;
}

export interface RezervacijaGostDto {
  id: number;
  gostId: number;
  imeGosta?: string;
  nazivFirme?: string;
  jeGlavniGost: boolean;
  posebneNapomene?: string;
}

export interface KreirajRezervacijuDto {
  sobaId: number;
  datumDolaska: string; // ISO date string
  datumOdlaska: string; // ISO date string
  brojOdraslih: number;
  brojDjece?: number;
  cijenaPoNoci: number;
  popust?: number;
  nacinRezervacije: NacinRezervacije;
  eksterniBrojRezervacije?: string;
  zahtjevi?: string;
  napomena?: string;
  slikaDokumenta?: string;
  gostIds?: number[];
  glavniGostId?: number;
  dodatniGosti?: { ime: string; prezime?: string }[];
}

export interface DostupnaSobaDto {
  idSobe: number;
  brojSobe: string;
  tipSobe: number;
  maksimalnoGostiju: number;
  imaDodatniKrevet: boolean;
  cijenaPoNociBAM: number;
  kratkiOpis?: string;
  opis?: string;
  status: number;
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
  eksterniBrojRezervacije?: string;
  status?: StatusRezervacije;
  zahtjevi?: string;
  napomena?: string;
  slikaDokumenta?: string;
}

export interface StatusRezervacijeDto {
  status: StatusRezervacije;
  razlog?: string;
}

export interface OtkaziRezervacijuDto {
  razlog: string;
}

// Paginovani odgovor sa servera
export interface PaginovaniOdgovorRezervacija {
  podaci: KratkiPregledRezervacijeDto[];
  ukupno: number;
  stranica: number;
  poStranici: number;
  ukupnoStranica: number;
}
