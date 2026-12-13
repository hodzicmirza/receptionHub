import { t } from "@/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getSveRecepcionere,
  getRecepcioneraPoId,
  createRecepcionera,
  azurirajRecepcionera,
  promijeniLozinku,
  obrisiRecepcionera
} from "../services/recepcionerService.ts";
import { RecepcionerDto, KreirajRecepcioneraDto, UpdateRecepcioneraDto, PromjeniLozinkuDto } from "@/types/dtos/recepcioner.dto";
import { toast } from "sonner";

export const useSviRecepcioneri = () => {
  return useQuery({
    queryKey: ['recepcioneri'],
    queryFn: getSveRecepcionere
  })
}

export const useRecepcioneraPoId = (idRecepcionera: number) => {
  return useQuery({
    queryKey: ['recepcioneri', idRecepcionera],
    queryFn: () => getRecepcioneraPoId(idRecepcionera),
    enabled: !!idRecepcionera && idRecepcionera > 0
  })
}

export const useCreateRecepcionera = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (noviRecepcioner: KreirajRecepcioneraDto) => createRecepcionera(noviRecepcioner),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recepcioneri'] })
      toast.success(t("poruke.recKreiran"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRecKreiranje"))
    }
  })
}

export const useAzurirajRecepcionera = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ idRecepcionera, azuriraniRecepcioner }: { idRecepcionera: number, azuriraniRecepcioner: UpdateRecepcioneraDto }) =>
      azurirajRecepcionera(idRecepcionera, azuriraniRecepcioner),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['recepcioneri'] })
      queryClient.invalidateQueries({ queryKey: ['recepcioneri', variables.idRecepcionera] })
      toast.success(t("poruke.recAzuriran"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRecAzuriranje"))
    }
  })
}

export const usePromijeniLozinkuRecepcionera = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ idRecepcionera, novaLozinka }: { idRecepcionera: number, novaLozinka: PromjeniLozinkuDto }) =>
      promijeniLozinku(idRecepcionera, novaLozinka),
    onSuccess: () => {
      toast.success(t("poruke.recLozinka"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRecLozinka"))
    }
  })
}

export const useObrisiRecepcionera = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (idRecepcionera: number) => obrisiRecepcionera(idRecepcionera),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recepcioneri'] })
      toast.success(t("poruke.recObrisan"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRecBrisanje"))
    }
  })
}
