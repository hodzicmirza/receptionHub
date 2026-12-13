export interface GostStatistikaDto {
  ukupno: number;
  danas: number;
  ovajMjesec: number;
  fizickaLica: number;
  pravnaLica: number;
  vip: number;
  topDrzave: DrzavaStatistika[];
}

export interface DrzavaStatistika {
  drzava: string;
  broj: number;
}
export interface DnevnaStavka {
  idRezervacije: number;
  brojRezervacije: string;
  brojSobe: string;
  datumDolaska: string;
  datumOdlaska: string;
  gostiju: number;
  gost: string | null;
  kasni: boolean;
}

export interface MjesecniPodatak {
  mjesec: string;
  godina: number;
  nocenja: number;
  gostiju: number;
  prihod: number;
  zauzetost: number;
}

export interface DashboardStatistikaDto {
  danas: string;
  dolasci: DnevnaStavka[];
  odlasci: DnevnaStavka[];
  gostijuUHotelu: number;
  sobe: {
    ukupno: number;
    uFunkciji: number;
    slobodne: number;
    zauzete: number;
    rezervisane: number;
    ciscenje: number;
    kvar: number;
  };
  zauzetostNocas: number;
  zauzeteNocas: number;
  prihodOvajMjesec: number;
  prihodProsliMjesec: number;
  nocenjaOvajMjesec: number;
  mjesecno: MjesecniPodatak[];
}
