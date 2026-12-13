export enum TipPozicije {
  Admin = 1,
  Recepcioner = 2,
}

export const TipPozicijeValues = {
  Admin: TipPozicije.Admin,
  Recepcioner: TipPozicije.Recepcioner,
};

// Backend u listi vraća poziciju kao tekst ("Admin"), a pri kreiranju/izmjeni očekuje broj
export const normalizujPoziciju = (p: unknown): TipPozicije =>
  p === "Admin" || p === TipPozicije.Admin || p === "1" ? TipPozicije.Admin : TipPozicije.Recepcioner;

export interface RecepcionerDto {
  idRecepcionera: number;
  ime: string;
  prezime: string;
  korisnickoIme: string;
  email?: string;
  brojTelefona?: string;
  pozicija: TipPozicije;
  aktivan: boolean;
  datumKreiranjaRacuna: string;
  posljednjiLogin?: string;
  slikaProfila?: string;
  napomena?: string;
}

export interface KreirajRecepcioneraDto {
  ime: string;
  prezime: string;
  korisnickoIme: string;
  email?: string;
  brojTelefona?: string;
  pozicija: TipPozicije;
  lozinka: string;
  slikaProfila?: string;
  napomena?: string;
}

export interface UpdateRecepcioneraDto {
  ime?: string;
  prezime?: string;
  email?: string;
  brojTelefona?: string;
  pozicija?: TipPozicije;
  aktivan?: boolean;
  slikaProfila?: string;
  napomena?: string;
}

export interface PromjeniLozinkuDto {
  staraLozinka: string;
  novaLozinka: string;
  potvrdaLozinke: string;
}