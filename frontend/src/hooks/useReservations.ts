import { t } from "@/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAllReservations,
  getReservationById,
  createReservation,
  updateReservation,
  changeReservationStatus,
  cancelReservation,
  deleteReservation,
  checkInGuest,
  checkOutGuest,
  getAvailableRooms,
} from "@/services/reservationService";
import { UpdateReservationDto, CreateReservationDto, ReservationStatus } from "@/types/dtos/reservation.dto";
import { toast } from "sonner";


export const useReservations = () => {
  return useQuery({
    queryKey: ["reservations"],
    queryFn: () => getAllReservations(1, 500),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
};

// Anything that changes reservations also affects rooms, stats and notifications
const invalidateAll = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["reservations"] });
  queryClient.invalidateQueries({ queryKey: ["rooms"] });
  queryClient.invalidateQueries({ queryKey: ["stats"] });
  queryClient.invalidateQueries({ queryKey: ["available-rooms"] });
};

export const useAvailableRooms = (from: string, toDate: string, guestCount: number) => {
  return useQuery({
    queryKey: ["available-rooms", from, toDate, guestCount],
    queryFn: () => getAvailableRooms(from, toDate, guestCount),
    enabled: !!from && !!toDate && toDate > from && guestCount > 0,
    staleTime: 15_000,
  });
};

export const useCheckInGuest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => checkInGuest(id),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.guestCheckedIn"));
    },
    onError: (error: Error) => toast.error(error.message || t("messages.errorCheckIn")),
  });
};

export const useCheckOutGuest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => checkOutGuest(id),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.guestCheckedOut"));
    },
    onError: (error: Error) => toast.error(error.message || t("messages.errorCheckOut")),
  });
};

export const useReservationById = (id: number) => {
  return useQuery({
    queryKey: ["reservations", id],
    queryFn: () => getReservationById(id),
    enabled: !!id,
  });
};


export const useCreateReservation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateReservationDto) => createReservation(dto),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.resCreated"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorResCreate"));
    },
  });
};

export const useUpdateReservation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateReservationDto }) =>
      updateReservation(id, dto),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.resUpdated"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorResUpdate"));
    },
  });
};

export const useChangeReservationStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ReservationStatus }) =>
      changeReservationStatus(id, status),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.resStatus"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorResStatus"));
    },
  });
};

export const useCancelReservation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      cancelReservation(id, reason),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.resCancelled"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorResCancellation"));
    },
  });
};

export const useDeleteReservation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteReservation(id),
    onSuccess: () => {
      invalidateAll(queryClient);
      toast.success(t("messages.resDeleted"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorResDelete"));
    },
  });
};
