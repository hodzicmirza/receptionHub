import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sobeApi } from "@/api/sobeApi";
import { AzurirajSobuDto, KreirajSobuDto, StatusSobe } from "@/types/soba.types";
import { toast } from "sonner";

export function useSobe() {
  return useQuery({ queryKey: ["sobe"], queryFn: sobeApi.getAll });
}

export function useSobaMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["sobe"] });

  const create = useMutation({
    mutationFn: (dto: KreirajSobuDto) => sobeApi.create(dto),
    onSuccess: () => { invalidate(); toast.success("Soba kreirana"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const update = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: AzurirajSobuDto }) => sobeApi.update(id, dto),
    onSuccess: () => { invalidate(); toast.success("Soba ažurirana"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: number) => sobeApi.remove(id),
    onSuccess: () => { invalidate(); toast.success("Soba obrisana"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: StatusSobe }) => sobeApi.updateStatus(id, status),
    onSuccess: () => { invalidate(); toast.success("Status ažuriran"); },
  });

  return { create, update, remove, updateStatus };
}
