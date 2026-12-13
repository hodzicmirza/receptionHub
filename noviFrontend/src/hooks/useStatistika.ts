import { useQuery } from "@tanstack/react-query";
import api from "@/services/api";
import { DashboardStatistikaDto } from "@/types/dtos/statistika.dto";

export const useDashboardStatistika = () =>
  useQuery({
    queryKey: ["statistika", "dashboard"],
    queryFn: async () => (await api.get<DashboardStatistikaDto>("/Statistika/dashboard")).data,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
