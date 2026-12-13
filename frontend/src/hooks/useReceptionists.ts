import { t } from "@/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAllReceptionists,
  getReceptionistById,
  createReceptionist,
  updateReceptionist,
  changePassword,
  deleteReceptionist
} from "../services/receptionistService.ts";
import { ReceptionistDto, CreateReceptionistDto, UpdateReceptionistDto, ChangePasswordDto } from "@/types/dtos/receptionist.dto";
import { toast } from "sonner";

export const useAllReceptionists = () => {
  return useQuery({
    queryKey: ['receptionists'],
    queryFn: getAllReceptionists
  })
}

export const useReceptionistById = (receptionistId: number) => {
  return useQuery({
    queryKey: ['receptionists', receptionistId],
    queryFn: () => getReceptionistById(receptionistId),
    enabled: !!receptionistId && receptionistId > 0
  })
}

export const useCreateReceptionist = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (newReceptionist: CreateReceptionistDto) => createReceptionist(newReceptionist),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receptionists'] })
      toast.success(t("messages.staffCreated"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorStaffCreate"))
    }
  })
}

export const useUpdateReceptionist = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ receptionistId, updatedReceptionist }: { receptionistId: number, updatedReceptionist: UpdateReceptionistDto }) =>
      updateReceptionist(receptionistId, updatedReceptionist),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['receptionists'] })
      queryClient.invalidateQueries({ queryKey: ['receptionists', variables.receptionistId] })
      toast.success(t("messages.staffUpdated"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorStaffUpdate"))
    }
  })
}

export const useChangeReceptionistPassword = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ receptionistId, newPassword }: { receptionistId: number, newPassword: ChangePasswordDto }) =>
      changePassword(receptionistId, newPassword),
    onSuccess: () => {
      toast.success(t("messages.staffPassword"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorStaffPassword"))
    }
  })
}

export const useDeleteReceptionist = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (receptionistId: number) => deleteReceptionist(receptionistId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receptionists'] })
      toast.success(t("messages.staffDeleted"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("messages.errorStaffDelete"))
    }
  })
}
