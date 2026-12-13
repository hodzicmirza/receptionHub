import api from "./api";
import type { GostDto, KreirajGostaDto, AzurirajGostaDto, PaginovaniOdgovorGostiju } from "../types/dtos/gost.dto";
import type { GostStatistikaDto } from "../types/dtos/statistika.dto";

// GET sve goste - paginirani odgovor
export const getSveGoste = async (
  stranica = 1,
  poStranici = 50,
  pretraga?: string,
): Promise<PaginovaniOdgovorGostiju> => {
  const response = await api.get<PaginovaniOdgovorGostiju>("/Gost", {
    params: { stranica, poStranici, pretraga },
  });
  return response.data;
};

// GET gosta po ID
export const getGostPoId = async (id: number): Promise<GostDto> => {
  const response = await api.get<GostDto>(`/Gost/${id}`);
  return response.data;
};

// GET pretraga gostiju (brza pretraga)
export const pretraziGoste = async (termin: string): Promise<GostDto[]> => {
  const response = await api.get<GostDto[]>("/Gost/pretraga", {
    params: { termin },
  });
  return response.data;
};

// GET statistika gostiju
export const getStatistikuGostiju = async (): Promise<GostStatistikaDto> => {
  const response = await api.get<GostStatistikaDto>("/Gost/statistika");
  return response.data;
};

// POST - kreiraj gosta
export const createGosta = async (noviGost: KreirajGostaDto): Promise<GostDto> => {
  const response = await api.post<GostDto>("/Gost", noviGost);
  return response.data;
};

// PUT - ažuriraj gosta
export const updateGosta = async (id: number, updateGost: AzurirajGostaDto): Promise<void> => {
  await api.put(`/Gost/${id}`, updateGost);
};

// PATCH - označi VIP
export const oznaciVip = async (id: number, vipStatus: boolean): Promise<void> => {
  await api.patch(`/Gost/${id}/oznaciVip`, { vipStatus });
};

// DELETE - obriši gosta
export const deleteGosta = async (id: number): Promise<void> => {
  await api.delete(`/Gost/${id}`);
};

// GET PDF gosta
export const getPdfGosta = (id: number): string => {
  return `/Gost/pdf/${id}`;
};
