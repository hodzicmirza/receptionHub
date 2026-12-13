export enum TipGosta {
  FizickoLice = 1,
  PravnoLice = 2
}

export interface GostDto {
  idGosta: number;
  tipGosta: TipGosta;
  ime?: string;
  prezime?: string;
  nazivFirme?: string;
  kontaktOsoba?: string;
  brojTelefona?: string;
  email?: string;
  drzava?: string;
  tipDokumenta?: string;
  slikaDokumenta?: string;
  vipGost: boolean;   // backend koristi "VIPGost" -> camelCase: "vipGost"
  imaDokument?: boolean; // lista ne šalje sliku, samo oznaku da postoji
  dodatno?: string;
  vrijemeKreiranja: string;
  recepcionerId: number;
  brojRezervacija?: number;
}

export interface KreirajGostaDto {
  tipGosta: TipGosta;
  ime?: string;
  prezime?: string;
  nazivFirme?: string;
  kontaktOsoba?: string;
  brojTelefona?: string;
  email?: string;
  drzava?: string;
  tipDokumenta?: string;
  slikaDokumenta?: string;
  vipGost?: boolean;
  dodatno?: string;
}

export interface AzurirajGostaDto {
  ime?: string;
  prezime?: string;
  nazivFirme?: string;
  kontaktOsoba?: string;
  brojTelefona?: string;
  email?: string;
  drzava?: string;
  tipDokumenta?: string;
  slikaDokumenta?: string;
  vipGost?: boolean;
  dodatno?: string;
}

export interface PaginovaniOdgovorGostiju {
  podaci: GostDto[];
  ukupno: number;
  stranica: number;
  poStranici: number;
  ukupnoStranica: number;
}