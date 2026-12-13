import { t } from "@/i18n";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getAllRooms,
  getRoomById,
  getFreeRooms,
  getRoomsByStatus,
  getRoomsByType,
  getRoomByNumber,
  changeRoomStatus,
  createRoom,
  updateRoom,
  deleteRoom
} from "../services/roomService.ts"

import {
  CreateRoomDto,
  UpdateRoomDto,
  RoomStatusDto,
  RoomStatus,
  RoomType
} from "../types/dtos/room.dto.ts"

import { toast } from "sonner";

// ALL ROOMS
export const useAllRooms = () => {
  return useQuery({
    queryKey: ['rooms'],
    queryFn: getAllRooms
  })
}

// ROOM BY ID
export const useRoomById = (id: number) => {
  return useQuery({
    queryKey: ['rooms', id],
    queryFn: () => getRoomById(id),
    enabled: !!id && id > 0
  })
}

// FREE ROOMS
export const useFreeRooms = () => {
  return useQuery({
    queryKey: ['rooms', 'free'],
    queryFn: getFreeRooms,
  })
}

// ROOMS BY STATUS
export const useRoomsByStatus = (roomStatus: RoomStatus) => {
  return useQuery({
    queryKey: ['rooms', 'status', roomStatus],
    queryFn: () => getRoomsByStatus(roomStatus!),
    enabled: roomStatus !== null
  })
}

// ROOMS BY TYPE
export const useRoomsByType = (roomType: RoomType) => {
  return useQuery({
    queryKey: ['rooms', 'type', roomType],
    queryFn: () => getRoomsByType(roomType!),
    enabled: roomType !== null
  })
}

// ROOM BY NUMBER (takes a string, not a number)
export const useRoomByNumber = (roomNumber: string) => {
  return useQuery({
    queryKey: ['rooms', 'number', roomNumber],
    queryFn: () => getRoomByNumber(roomNumber),
    enabled: !!roomNumber && roomNumber.length > 0
  })
}

// CREATE ROOM
export const useCreateRoom = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (newRoom: CreateRoomDto) => createRoom(newRoom),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      toast.success(t("messages.roomCreated"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorRoomCreate"))
    }
  })
}

// UPDATE ROOM - takes { id, dto }, as used in Rooms.tsx
export const useUpdateRoom = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, dto }: { id: number, dto: UpdateRoomDto }) => updateRoom(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      queryClient.invalidateQueries({ queryKey: ['rooms', variables.id] })
      toast.success(t("messages.roomUpdated"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorRoomUpdate"))
    }
  })
}

// CHANGE ROOM STATUS - takes { id, newStatus: RoomStatus }, as used in Rooms.tsx
export const useChangeRoomStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, newStatus }: { id: number, newStatus: RoomStatus }) =>
      changeRoomStatus(id, { status: newStatus }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['rooms', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      toast.success(t("messages.roomStatus"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorRoomStatus"))
    }
  })
}

// DELETE ROOM
export const useDeleteRoom = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteRoom(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      toast.success(t("messages.roomDeleted"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorRoomDelete"))
    }
  })
}
