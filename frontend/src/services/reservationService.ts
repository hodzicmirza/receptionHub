import api from './api';
import {
  UpdateReservationDto,
  CreateReservationDto,
  ReservationDto,
  ReservationSummaryDto,
  PagedReservationsResponse,
  ReservationStatus,
  CancelReservationDto,
  AvailableRoomDto,
} from '../types/dtos/reservation.dto.ts';

// GET all reservations - the backend returns a paged response
export const getAllReservations = async (
  page = 1,
  perPage = 500,
): Promise<ReservationSummaryDto[]> => {
  const response = await api.get<PagedReservationsResponse>('/Reservation', {
    params: { page, perPage },
  });
  // Take the 'data' array from the paged response
  return response.data.data ?? [];
};

// GET one reservation by ID
export const getReservationById = async (id: number): Promise<ReservationDto> => {
  const response = await api.get<ReservationDto>(`/Reservation/${id}`);
  return response.data;
};

// POST - create a reservation
export const createReservation = async (newReservation: CreateReservationDto): Promise<ReservationDto> => {
  const response = await api.post<ReservationDto>('/Reservation', newReservation);
  return response.data;
};

// PUT - update a reservation
export const updateReservation = async (id: number, updateReservation: UpdateReservationDto): Promise<void> => {
  await api.put(`/Reservation/${id}`, updateReservation);
};

// PATCH - change the reservation status
export const changeReservationStatus = async (id: number, status: ReservationStatus): Promise<void> => {
  await api.patch(`/Reservation/${id}/status`, { status });
};

// POST - cancel a reservation (requires a reason)
export const cancelReservation = async (id: number, reason: string): Promise<void> => {
  const dto: CancelReservationDto = { reason };
  await api.post(`/Reservation/${id}/cancel`, dto);
};

// DELETE - delete a reservation (cancelled only, Admin only)
export const deleteReservation = async (id: number): Promise<void> => {
  await api.delete(`/Reservation/${id}`);
};

// POST - check-in
export const checkInGuest = async (id: number): Promise<void> => {
  await api.post(`/Reservation/${id}/check-in`);
};

// POST - check-out - the room goes to cleaning
export const checkOutGuest = async (id: number): Promise<void> => {
  await api.post(`/Reservation/${id}/check-out`);
};

// GET - rooms free for the whole period that fit the requested number of guests
export const getAvailableRooms = async (
  from: string,
  toDate: string,
  guestCount: number,
): Promise<AvailableRoomDto[]> => {
  const response = await api.get<AvailableRoomDto[]>('/Reservation/available-rooms', {
    params: { from, to: toDate, guestCount },
  });
  return response.data;
};
