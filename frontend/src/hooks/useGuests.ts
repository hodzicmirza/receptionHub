import { t } from "@/i18n";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAllGuests,
  getGuestById,
  searchGuests,
  getGuestStats,
  createGuest,
  updateGuest,
  setVip,
  deleteGuest,
} from "../services/guestService";
import { CreateGuestDto, UpdateGuestDto } from "@/types/dtos/guest.dto";
import { toast } from "sonner";

export const useAllGuests = (page = 1, perPage = 50, search?: string) => {
  return useQuery({
    queryKey: ['guests', page, perPage, search],
    queryFn: () => getAllGuests(page, perPage, search),
    placeholderData: keepPreviousData,
  });
};

export const useGuestById = (id: number) => {
  return useQuery({
    queryKey: ['guests', id],
    queryFn: () => getGuestById(id),
    enabled: !!id && id > 0,
  });
};

export const useSearchGuests = (term: string) => {
  return useQuery({
    queryKey: ['guests', 'search', term],
    queryFn: () => searchGuests(term),
    enabled: !!term && term.length >= 2,
  });
};

export const useGuestStats = () => {
  return useQuery({
    queryKey: ['guests', 'stats'],
    queryFn: getGuestStats,
  });
};

export const useCreateGuest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (newGuest: CreateGuestDto) => createGuest(newGuest),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.success(t("messages.guestCreated"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorGuestCreate"));
    },
  });
};

export const useUpdateGuest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateGuestDto }) => updateGuest(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      queryClient.invalidateQueries({ queryKey: ['guests', variables.id] });
      toast.success(t("messages.guestUpdated"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorGuestUpdate"));
    },
  });
};

export const useSetVip = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, vipStatus }: { id: number; vipStatus: boolean }) => setVip(id, vipStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.success(t("messages.guestVip"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorGuestVip"));
    },
  });
};

export const useDeleteGuest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteGuest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      toast.success(t("messages.guestDeleted"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorGuestDelete"));
    },
  });
};
