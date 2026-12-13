import { t } from "@/i18n";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getSveSobe,
  getSobuPoId,
  getSlobodneSobe,
  getSobePoStatusu,
  getSobuPoTipu,
  getSobuPoBroju,
  promjeniStatusSobe,
  createSobu,
  updateSobu,
  deleteSobu
} from "../services/roomService.ts"

import {
  KreirajSobuDto,
  AzurirajSobuDto,
  StatusSobeDto,
  StatusSobe,
  TipSobe
} from "../types/dtos/soba.dto.ts"

import { toast } from "sonner";

// SVE SOBE
export const useSveSobe = () => {
  return useQuery({
    queryKey: ['sobe'],
    queryFn: getSveSobe
  })
}

// SOBA PO ID
export const useSobuPoId = (id: number) => {
  return useQuery({
    queryKey: ['sobe', id],
    queryFn: () => getSobuPoId(id),
    enabled: !!id && id > 0
  })
}

// SLOBODNE SOBE
export const useSlobodneSobe = () => {
  return useQuery({
    queryKey: ['sobe', 'slobodne'],
    queryFn: getSlobodneSobe,
  })
}

// SOBE PO STATUSU
export const useSobePoStatusu = (statusSobe: StatusSobe) => {
  return useQuery({
    queryKey: ['sobe', 'status', statusSobe],
    queryFn: () => getSobePoStatusu(statusSobe!),
    enabled: statusSobe !== null
  })
}

// SOBE PO TIPU
export const useSobePoTipu = (tipSobe: TipSobe) => {
  return useQuery({
    queryKey: ['sobe', 'tip', tipSobe],
    queryFn: () => getSobuPoTipu(tipSobe!),
    enabled: tipSobe !== null
  })
}

// SOBE PO BROJU (prima string, ne number)
export const useSobePoBroju = (brojSobe: string) => {
  return useQuery({
    queryKey: ['sobe', 'broj', brojSobe],
    queryFn: () => getSobuPoBroju(brojSobe),
    enabled: !!brojSobe && brojSobe.length > 0
  })
}

// KREIRAJ SOBU
export const useKreirajSobu = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (novaSoba: KreirajSobuDto) => createSobu(novaSoba),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sobe'] })
      toast.success(t("poruke.sobaKreirana"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaSobaKreiranje"))
    }
  })
}

// AZURIRAJ SOBU - prima { id, dto } - usklađeno sa Sobe.tsx
export const useAzurirajSobu = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, dto }: { id: number, dto: AzurirajSobuDto }) => updateSobu(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['sobe'] })
      queryClient.invalidateQueries({ queryKey: ['sobe', variables.id] })
      toast.success(t("poruke.sobaAzurirana"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaSobaAzuriranje"))
    }
  })
}

// PROMJENI STATUS SOBE - prima { id, noviStatus: StatusSobe } usklađeno sa Sobe.tsx
export const usePromjeniStatusSobe = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, noviStatus }: { id: number, noviStatus: StatusSobe }) =>
      promjeniStatusSobe(id, { status: noviStatus }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['sobe', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['sobe'] })
      toast.success(t("poruke.sobaStatus"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaSobaStatus"))
    }
  })
}

// OBRISI SOBU
export const useObrisiSobu = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteSobu(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sobe'] })
      toast.success(t("poruke.sobaObrisana"))
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaSobaBrisanje"))
    }
  })
}
