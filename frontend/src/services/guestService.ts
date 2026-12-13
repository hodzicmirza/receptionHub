import api from "./api";
import type { GuestDto, CreateGuestDto, UpdateGuestDto, PagedGuestsResponse } from "../types/dtos/guest.dto";
import type { GuestStatsDto } from "../types/dtos/stats.dto";

// GET all guests - paged response
export const getAllGuests = async (
  page = 1,
  perPage = 50,
  search?: string,
): Promise<PagedGuestsResponse> => {
  const response = await api.get<PagedGuestsResponse>("/Guest", {
    params: { page, perPage, search },
  });
  return response.data;
};

// GET guest by ID
export const getGuestById = async (id: number): Promise<GuestDto> => {
  const response = await api.get<GuestDto>(`/Guest/${id}`);
  return response.data;
};

// GET guest search (quick search)
export const searchGuests = async (term: string): Promise<GuestDto[]> => {
  const response = await api.get<GuestDto[]>("/Guest/search", {
    params: { term },
  });
  return response.data;
};

// GET guest stats
export const getGuestStats = async (): Promise<GuestStatsDto> => {
  const response = await api.get<GuestStatsDto>("/Guest/stats");
  return response.data;
};

// POST - create a guest
export const createGuest = async (newGuest: CreateGuestDto): Promise<GuestDto> => {
  const response = await api.post<GuestDto>("/Guest", newGuest);
  return response.data;
};

// PUT - update a guest
export const updateGuest = async (id: number, updateGuest: UpdateGuestDto): Promise<void> => {
  await api.put(`/Guest/${id}`, updateGuest);
};

// PATCH - set VIP
export const setVip = async (id: number, vipStatus: boolean): Promise<void> => {
  await api.patch(`/Guest/${id}/vip`, { vipStatus });
};

// DELETE - delete a guest
export const deleteGuest = async (id: number): Promise<void> => {
  await api.delete(`/Guest/${id}`);
};

// GET guest PDF
export const getGuestPdf = (id: number): string => {
  return `/Guest/pdf/${id}`;
};
