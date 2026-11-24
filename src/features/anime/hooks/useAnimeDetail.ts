import { useQuery } from "@tanstack/react-query";
import { getAnimeDetail } from "../api/anilist";

export function useAnimeDetail(id: number) {
  return useQuery({
    queryKey: ["anime-detail", id],
    queryFn: () => getAnimeDetail(id),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 1000 * 60 * 60 * 24,
    retry: false,
  });
}
