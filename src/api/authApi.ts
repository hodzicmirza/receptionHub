import { api } from "./api";
import { LoginDto, LoginResponseDto } from "@/types/auth.types";
import { mockRecepcioneri } from "./mockData";

export const authApi = {
  login: async (dto: LoginDto): Promise<LoginResponseDto> => {
    return api.request(async () => {
      const user = mockRecepcioneri.find((r) => r.korisnickoIme === dto.korisnickoIme && r.aktivan);
      if (!user || dto.lozinka.length < 3) {
        throw new Error("Pogrešno korisničko ime ili lozinka");
      }
      const token = `mock.${btoa(user.korisnickoIme)}.${Date.now()}`;
      const istice = new Date(Date.now() + 8 * 3600 * 1000).toISOString();
      return {
        token,
        istice,
        tip: "Bearer",
        ime: user.ime,
        prezime: user.prezime,
        korisnickoIme: user.korisnickoIme,
        pozicija: user.pozicija,
      };
    });
  },
  logout: async () => {
    return api.request(async () => ({ ok: true }));
  },
};
