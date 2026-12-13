import api from "./api";
import type {
  SobaDto,
  KreirajSobuDto,
  AzurirajSobuDto,
  StatusSobeDto,
  TipSobe,
  StatusSobe
} from "../types/dtos/soba.dto.ts"

// GET sve sobe - vraća direktan niz
export const getSveSobe = async (): Promise<SobaDto[]> => {
  const response = await api.get<SobaDto[]>("/Soba")
  return response.data;
}

export const getSobuPoId = async (id: number): Promise<SobaDto> => {
  const response = await api.get<SobaDto>(`/Soba/${id}`)
  return response.data
}

export const getSlobodneSobe = async (): Promise<SobaDto[]> => {
  const response = await api.get<SobaDto[]>(`/Soba/slobodne`)
  return response.data
}

export const getSobuPoBroju = async (brojSobe: string): Promise<SobaDto> => {
  const response = await api.get<SobaDto>(`/Soba/broj/${brojSobe}`)
  return response.data
}

export const getSobePoStatusu = async (status: StatusSobe): Promise<SobaDto[]> => {
  const response = await api.get<SobaDto[]>(`/Soba/status/${status}`)
  return response.data
}

export const getSobuPoTipu = async (tipSobe: TipSobe): Promise<SobaDto[]> => {
  const response = await api.get<SobaDto[]>(`/Soba/tip/${tipSobe}`)
  return response.data
}

export const createSobu = async (novaSoba: KreirajSobuDto): Promise<SobaDto> => {
  const response = await api.post<SobaDto>("/Soba", novaSoba)
  return response.data;
}

export const updateSobu = async (id: number, updateSoba: AzurirajSobuDto): Promise<void> => {
  await api.put(`/Soba/${id}`, updateSoba)
}

export const promjeniStatusSobe = async (id: number, statusSobe: StatusSobeDto): Promise<void> => {
  await api.patch(`/Soba/${id}/status`, statusSobe)
}

export const deleteSobu = async (id: number): Promise<void> => {
  await api.delete(`/Soba/${id}`)
}
