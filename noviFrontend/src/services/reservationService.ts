import api from './api';
import {
  AzurirajRezervacijuDto,
  KreirajRezervacijuDto,
  RezervacijaDto,
  KratkiPregledRezervacijeDto,
  PaginovaniOdgovorRezervacija,
  StatusRezervacije,
  OtkaziRezervacijuDto,
  DostupnaSobaDto,
} from '../types/dtos/rezervacija.dto.ts';

// GET sve rezervacije - backend vraća paginirani odgovor
export const getSveRezervacije = async (
  stranica = 1,
  poStranici = 500,
): Promise<KratkiPregledRezervacijeDto[]> => {
  const response = await api.get<PaginovaniOdgovorRezervacija>('/Rezervacija', {
    params: { stranica, poStranici },
  });
  // Izvuci 'podaci' niz iz paginiranog odgovora
  return response.data.podaci ?? [];
};

// GET jednu rezervaciju po ID
export const getRezervacijuPoId = async (id: number): Promise<RezervacijaDto> => {
  const response = await api.get<RezervacijaDto>(`/Rezervacija/${id}`);
  return response.data;
};

// POST - kreiraj novu rezervaciju
export const createRezervaciju = async (novaRezervacija: KreirajRezervacijuDto): Promise<RezervacijaDto> => {
  const response = await api.post<RezervacijaDto>('/Rezervacija', novaRezervacija);
  return response.data;
};

// PUT - ažuriraj rezervaciju
export const updateRezervaciju = async (id: number, updateRezervacija: AzurirajRezervacijuDto): Promise<void> => {
  await api.put(`/Rezervacija/${id}`, updateRezervacija);
};

// PATCH - promijeni status rezervacije
export const promjeniStatusRezervacije = async (id: number, status: StatusRezervacije): Promise<void> => {
  await api.patch(`/Rezervacija/${id}/status`, { status });
};

// POST - otkazi rezervaciju (zahtijeva razlog)
export const otkaziRezervaciju = async (id: number, razlog: string): Promise<void> => {
  const dto: OtkaziRezervacijuDto = { razlog };
  await api.post(`/Rezervacija/${id}/otkazi`, dto);
};

// DELETE - obriši rezervaciju (samo otkazane, samo Admin)
export const deleteRezervaciju = async (id: number): Promise<void> => {
  await api.delete(`/Rezervacija/${id}`);
};

// POST - check-in (prijava gosta)
export const prijaviGosta = async (id: number): Promise<void> => {
  await api.post(`/Rezervacija/${id}/prijava`);
};

// POST - check-out (odjava gosta) - soba ide na čišćenje
export const odjaviGosta = async (id: number): Promise<void> => {
  await api.post(`/Rezervacija/${id}/odjava`);
};

// GET - sobe slobodne u cijelom periodu, u koje stane traženi broj gostiju
export const getDostupneSobe = async (
  od: string,
  doDatuma: string,
  brojGostiju: number,
): Promise<DostupnaSobaDto[]> => {
  const response = await api.get<DostupnaSobaDto[]>('/Rezervacija/dostupne-sobe', {
    params: { od, do: doDatuma, brojGostiju },
  });
  return response.data;
};
