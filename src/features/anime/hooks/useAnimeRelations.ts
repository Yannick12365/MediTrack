import { useQuery } from "@tanstack/react-query";
import { getAnimeRelations } from "../api/anilist";

export function useAnimeRelations(id: number) {
  return useQuery({
    queryKey: ["anime-relations", id],
    queryFn: () => getAnimeRelations(id),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 1000 * 60 * 10,
  });
}
