import { t } from "@/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getSveRezervacije,
  getRezervacijuPoId,
  createRezervaciju,
  updateRezervaciju,
  promjeniStatusRezervacije,
  otkaziRezervaciju,
  deleteRezervaciju,
  prijaviGosta,
  odjaviGosta,
  getDostupneSobe,
} from "@/services/reservationService";
import { AzurirajRezervacijuDto, KreirajRezervacijuDto, StatusRezervacije } from "@/types/dtos/rezervacija.dto";
import { toast } from "sonner";


export const useRezervacije = () => {
  return useQuery({
    queryKey: ["rezervacije"],
    queryFn: () => getSveRezervacije(1, 500),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
};

// Sve što mijenja rezervacije utiče i na sobe, statistiku i notifikacije
const invalidirajSve = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["rezervacije"] });
  queryClient.invalidateQueries({ queryKey: ["sobe"] });
  queryClient.invalidateQueries({ queryKey: ["statistika"] });
  queryClient.invalidateQueries({ queryKey: ["dostupne-sobe"] });
};

export const useDostupneSobe = (od: string, doDatuma: string, brojGostiju: number) => {
  return useQuery({
    queryKey: ["dostupne-sobe", od, doDatuma, brojGostiju],
    queryFn: () => getDostupneSobe(od, doDatuma, brojGostiju),
    enabled: !!od && !!doDatuma && doDatuma > od && brojGostiju > 0,
    staleTime: 15_000,
  });
};

export const usePrijaviGosta = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => prijaviGosta(id),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.gostPrijavljen"));
    },
    onError: (error: Error) => toast.error(error.message || t("poruke.greskaPrijava")),
  });
};

export const useOdjaviGosta = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => odjaviGosta(id),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.gostOdjavljen"));
    },
    onError: (error: Error) => toast.error(error.message || t("poruke.greskaOdjava")),
  });
};

export const useRezervacijaPoId = (id: number) => {
  return useQuery({
    queryKey: ["rezervacije", id],
    queryFn: () => getRezervacijuPoId(id),
    enabled: !!id,
  });
};


export const useKreirajRezervaciju = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: KreirajRezervacijuDto) => createRezervaciju(dto),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.rezKreirana"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRezKreiranje"));
    },
  });
};

export const useAzurirajRezervaciju = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: AzurirajRezervacijuDto }) =>
      updateRezervaciju(id, dto),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.rezAzurirana"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRezAzuriranje"));
    },
  });
};

export const usePromijeniStatusRezervacije = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: StatusRezervacije }) =>
      promjeniStatusRezervacije(id, status),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.rezStatus"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRezStatus"));
    },
  });
};

export const useOtkaziRezervaciju = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, razlog }: { id: number; razlog: string }) =>
      otkaziRezervaciju(id, razlog),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.rezOtkazana"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRezOtkazivanje"));
    },
  });
};

export const useObrisiRezervaciju = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteRezervaciju(id),
    onSuccess: () => {
      invalidirajSve(queryClient);
      toast.success(t("poruke.rezObrisana"));
    },
    onError: (error: Error) => {
      toast.error(error.message || t("poruke.greskaRezBrisanje"));
    },
  });
};
