import api from "./api.ts"
import { RecepcionerDto, KreirajRecepcioneraDto, UpdateRecepcioneraDto, PromjeniLozinkuDto } from "../types/dtos/recepcioner.dto.ts"

// GET sve recepcionere - vraća direktan niz (nije paginirano)
export const getSveRecepcionere = async (): Promise<RecepcionerDto[]> => {
  const response = await api.get<RecepcionerDto[]>("/Recepcioner")
  return response.data;
}

export const getRecepcioneraPoId = async (id: number): Promise<RecepcionerDto> => {
  const response = await api.get<RecepcionerDto>(`/Recepcioner/${id}`)
  return response.data;
}

export const createRecepcionera = async (noviRecepcioner: KreirajRecepcioneraDto): Promise<RecepcionerDto> => {
  const response = await api.post<RecepcionerDto>("/Recepcioner", noviRecepcioner)
  return response.data
}

export const azurirajRecepcionera = async (idRecepcionera: number, azuriraniRecepcioner: UpdateRecepcioneraDto): Promise<void> => {
  await api.put(`/Recepcioner/${idRecepcionera}`, azuriraniRecepcioner)
}

// PATCH - promijeni lozinku (ispravan endpoint)
export const promijeniLozinku = async (idRecepcionera: number, novaLozinka: PromjeniLozinkuDto): Promise<void> => {
  await api.patch(`/Recepcioner/${idRecepcionera}/promijeniLozinku`, novaLozinka)
}

export const obrisiRecepcionera = async (idRecepcionera: number): Promise<void> => {
  await api.delete(`/Recepcioner/${idRecepcionera}`)
}
