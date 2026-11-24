import { useQuery } from "@tanstack/react-query";

import { getStoredAnimeFranchise } from "@/database/animeFranchiseRepository";
import { ensureAnimeFranchiseCached } from "../services/animeFranchiseCache";
import { groupAnimeFranchise } from "../utils/animeGrouping";

export function useAnimeFranchise(id: number) {
  return useQuery({
    queryKey: ["anime-franchise", id],
    queryFn: async () => {
      await ensureAnimeFranchiseCached(id);

      const stored = await getStoredAnimeFranchise(id);
      if (!stored) {
        throw new Error("Die Anime-Franchise konnte nicht lokal gespeichert werden.");
      }

      const rootAnime =
        stored.entries.find((entry) => entry.media.id === stored.rootAnimeId)
          ?.media ?? stored.anime;

      return {
        anime: stored.anime,
        rootAnime,
        franchise: groupAnimeFranchise(stored.entries),
      };
    },
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 1000 * 60 * 60 * 24,
    retry: false,
  });
}
