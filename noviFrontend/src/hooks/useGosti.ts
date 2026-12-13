import { t } from "@/i18n";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getSveGoste,
  getGostPoId,
  pretraziGoste,
  getStatistikuGostiju,
  createGosta,
  updateGosta,
  oznaciVip,
  deleteGosta,
} from "../services/gostService";
import { KreirajGostaDto, AzurirajGostaDto } from "@/types/dtos/gost.dto";
import { toast } from "sonner";

export const useSviGosti = (stranica = 1, poStranici = 50, pretraga?: string) => {
  return useQuery({
    queryKey: ['gosti', stranica, poStranici, pretraga],
    queryFn: () => getSveGoste(stranica, poStranici, pretraga),
    placeholderData: keepPreviousData,
  });
};

export const useGostPoId = (id: number) => {
  return useQuery({
    queryKey: ['gosti', id],
    queryFn: () => getGostPoId(id),
    enabled: !!id && id > 0,
  });
};

export const usePretraziGoste = (termin: string) => {
  return useQuery({
    queryKey: ['gosti', 'pretraga', termin],
    queryFn: () => pretraziGoste(termin),
    enabled: !!termin && termin.length >= 2,
  });
};

export const useStatistikaGostiju = () => {
  return useQuery({
    queryKey: ['gosti', 'statistika'],
    queryFn: getStatistikuGostiju,
  });
};

export const useCreateGosta = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noviGost: KreirajGostaDto) => createGosta(noviGost),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gosti'] });
      toast.success(t("poruke.gostKreiran"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaGostKreiranje"));
    },
  });
};

export const useAzurirajGosta = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: AzurirajGostaDto }) => updateGosta(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['gosti'] });
      queryClient.invalidateQueries({ queryKey: ['gosti', variables.id] });
      toast.success(t("poruke.gostAzuriran"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaGostAzuriranje"));
    },
  });
};

export const useOznaciVip = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, vipStatus }: { id: number; vipStatus: boolean }) => oznaciVip(id, vipStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gosti'] });
      toast.success(t("poruke.gostVip"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaGostVip"));
    },
  });
};

export const useObrisiGosta = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteGosta(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gosti'] });
      toast.success(t("poruke.gostObrisan"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaGostBrisanje"));
    },
  });
};
