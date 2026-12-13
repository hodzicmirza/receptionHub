import api from "./api";
import type {
  RoomDto,
  CreateRoomDto,
  UpdateRoomDto,
  RoomStatusDto,
  RoomType,
  RoomStatus
} from "../types/dtos/room.dto.ts"

// GET all rooms - returns a plain array
export const getAllRooms = async (): Promise<RoomDto[]> => {
  const response = await api.get<RoomDto[]>("/Room")
  return response.data;
}

export const getRoomById = async (id: number): Promise<RoomDto> => {
  const response = await api.get<RoomDto>(`/Room/${id}`)
  return response.data
}

export const getFreeRooms = async (): Promise<RoomDto[]> => {
  const response = await api.get<RoomDto[]>(`/Room/free`)
  return response.data
}

export const getRoomByNumber = async (roomNumber: string): Promise<RoomDto> => {
  const response = await api.get<RoomDto>(`/Room/number/${roomNumber}`)
  return response.data
}

export const getRoomsByStatus = async (status: RoomStatus): Promise<RoomDto[]> => {
  const response = await api.get<RoomDto[]>(`/Room/status/${status}`)
  return response.data
}

export const getRoomsByType = async (roomType: RoomType): Promise<RoomDto[]> => {
  const response = await api.get<RoomDto[]>(`/Room/type/${roomType}`)
  return response.data
}

export const createRoom = async (newRoom: CreateRoomDto): Promise<RoomDto> => {
  const response = await api.post<RoomDto>("/Room", newRoom)
  return response.data;
}

export const updateRoom = async (id: number, updateRoom: UpdateRoomDto): Promise<void> => {
  await api.put(`/Room/${id}`, updateRoom)
}

export const changeRoomStatus = async (id: number, roomStatus: RoomStatusDto): Promise<void> => {
  await api.patch(`/Room/${id}/status`, roomStatus)
}

export const deleteRoom = async (id: number): Promise<void> => {
  await api.delete(`/Room/${id}`)
}
