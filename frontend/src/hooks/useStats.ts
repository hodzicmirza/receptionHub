import { useQuery } from "@tanstack/react-query";
import api from "@/services/api";
import { DashboardStatsDto } from "@/types/dtos/stats.dto";

export const useDashboardStats = () =>
  useQuery({
    queryKey: ["stats", "dashboard"],
    queryFn: async () => (await api.get<DashboardStatsDto>("/Stats/dashboard")).data,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
