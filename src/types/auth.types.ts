export interface LoginDto {
  korisnickoIme: string;
  lozinka: string;
}

export interface TokenDto {
  token: string;
  istice: string;
  tip: string;
  ime: string;
  prezime: string;
  korisnickoIme: string;
  pozicija: string;
}

export type LoginResponseDto = TokenDto;
