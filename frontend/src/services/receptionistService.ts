import api from "./api.ts"
import { ReceptionistDto, CreateReceptionistDto, UpdateReceptionistDto, ChangePasswordDto } from "../types/dtos/receptionist.dto.ts"

// GET all receptionists - returns a plain array (not paged)
export const getAllReceptionists = async (): Promise<ReceptionistDto[]> => {
  const response = await api.get<ReceptionistDto[]>("/Receptionist")
  return response.data;
}

export const getReceptionistById = async (id: number): Promise<ReceptionistDto> => {
  const response = await api.get<ReceptionistDto>(`/Receptionist/${id}`)
  return response.data;
}

export const createReceptionist = async (newReceptionist: CreateReceptionistDto): Promise<ReceptionistDto> => {
  const response = await api.post<ReceptionistDto>("/Receptionist", newReceptionist)
  return response.data
}

export const updateReceptionist = async (receptionistId: number, updatedReceptionist: UpdateReceptionistDto): Promise<void> => {
  await api.put(`/Receptionist/${receptionistId}`, updatedReceptionist)
}

// PATCH - change password
export const changePassword = async (receptionistId: number, newPassword: ChangePasswordDto): Promise<void> => {
  await api.patch(`/Receptionist/${receptionistId}/change-password`, newPassword)
}

export const deleteReceptionist = async (receptionistId: number): Promise<void> => {
  await api.delete(`/Receptionist/${receptionistId}`)
}
