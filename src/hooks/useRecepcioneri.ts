import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recepcioneriApi } from "@/api/recepcioneriApi";
import { KreirajRecepcioneraDto, UpdateRecepcioneraDto } from "@/types/recepcioner.types";
import { toast } from "sonner";

export function useRecepcioneri() {
  return useQuery({ queryKey: ["recepcioneri"], queryFn: recepcioneriApi.getAll });
}

export function useRecepcionerMutations() {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: ["recepcioneri"] });

  const create = useMutation({
    mutationFn: (dto: KreirajRecepcioneraDto) => recepcioneriApi.create(dto),
    onSuccess: () => { inv(); toast.success("Recepcioner kreiran"); },
  });
  const update = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateRecepcioneraDto }) => recepcioneriApi.update(id, dto),
    onSuccess: () => { inv(); toast.success("Recepcioner ažuriran"); },
  });
  const remove = useMutation({
    mutationFn: (id: number) => recepcioneriApi.remove(id),
    onSuccess: () => { inv(); toast.success("Recepcioner obrisan"); },
  });
  const toggle = useMutation({
    mutationFn: (id: number) => recepcioneriApi.toggle(id),
    onSuccess: () => { inv(); toast.success("Status promijenjen"); },
  });

  return { create, update, remove, toggle };
}
