import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { rezervacijeApi } from "@/api/rezervacijeApi";
import { AzurirajRezervacijuDto, KreirajRezervacijuDto, StatusRezervacije } from "@/types/rezervacija.types";
import { toast } from "sonner";

export function useRezervacije() {
  return useQuery({ queryKey: ["rezervacije"], queryFn: rezervacijeApi.getAll });
}

export function useRezervacijeMutations() {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: ["rezervacije"] });

  const create = useMutation({
    mutationFn: (dto: KreirajRezervacijuDto) => rezervacijeApi.create(dto),
    onSuccess: () => { inv(); toast.success("Rezervacija kreirana"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: AzurirajRezervacijuDto }) => rezervacijeApi.update(id, dto),
    onSuccess: () => { inv(); toast.success("Rezervacija ažurirana"); },
  });
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: StatusRezervacije }) => rezervacijeApi.updateStatus(id, status),
    onSuccess: () => { inv(); toast.success("Status ažuriran"); },
  });
  const remove = useMutation({
    mutationFn: (id: number) => rezervacijeApi.remove(id),
    onSuccess: () => { inv(); toast.success("Rezervacija obrisana"); },
  });

  return { create, update, updateStatus, remove };
}
