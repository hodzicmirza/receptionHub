export enum TipSobe {
  Standard = 0,
  Superior = 1,
  Deluxe = 2,
  Apartman = 3,
  Studios = 4,
}

export enum StatusSobe {
  Slobodna = 0,
  Zauzeta = 1,
  Ciscenje = 2,
  Rezervisana = 3,
  VanFunkcije = 4,
}

export interface Soba {
  idSobe: number;
  brojSobe: string;
  tipSobe: TipSobe;
  maksimalnoGostiju: number;
  brojKreveta: number;
  brojBracnihKreveta?: number;
  brojOdvojenihKreveta?: number;
  imaDodatniKrevet: boolean;
  cijenaPoNociBAM: number;
  opis?: string;
  kratkiOpis?: string;
  imaTv: boolean;
  imaKlimu: boolean;
  imaMiniBar: boolean;
  imaPogledNaGrad: boolean;
  imaWiFi: boolean;
  imaRadniSto: boolean;
  imaFen: boolean;
  imaPeglu: boolean;
  imaKupatilo: boolean;
  imaTus: boolean;
  status: StatusSobe;
  planiranoOslobadjanje?: string;
  glavnaSlika?: string;
  napomena?: string;
  vrijemeKreiranja: string;
  kreiraoRecepcionerId?: number;
  vrijemeAzuriranja?: string;
  brojAktivnihRezervacija: number;
}

export interface KreirajSobuDto {
  brojSobe: string;
  tipSobe: TipSobe;
  maksimalnoGostiju: number;
  brojKreveta: number;
  brojBracnihKreveta?: number;
  brojOdvojenihKreveta?: number;
  imaDodatniKrevet?: boolean;
  cijenaPoNociBAM: number;
  opis?: string;
  kratkiOpis?: string;
  imaTv?: boolean;
  imaKlimu?: boolean;
  imaMiniBar?: boolean;
  imaPogledNaGrad?: boolean;
  imaWiFi?: boolean;
  imaRadniSto?: boolean;
  imaFen?: boolean;
  imaPeglu?: boolean;
  imaKupatilo?: boolean;
  imaTus?: boolean;
  glavnaSlika?: string;
  napomena?: string;
}

export interface AzurirajSobuDto extends Partial<KreirajSobuDto> {
  status?: StatusSobe;
  planiranoOslobadjanje?: string;
}

export const TipSobeLabel: Record<TipSobe, string> = {
  [TipSobe.Standard]: "Standard",
  [TipSobe.Superior]: "Superior",
  [TipSobe.Deluxe]: "Deluxe",
  [TipSobe.Apartman]: "Apartman",
  [TipSobe.Studios]: "Studios",
};

export const StatusSobeLabel: Record<StatusSobe, string> = {
  [StatusSobe.Slobodna]: "Slobodna",
  [StatusSobe.Zauzeta]: "Zauzeta",
  [StatusSobe.Ciscenje]: "Čišćenje",
  [StatusSobe.Rezervisana]: "Rezervisana",
  [StatusSobe.VanFunkcije]: "Van funkcije",
};
