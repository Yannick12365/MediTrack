import { useQuery } from "@tanstack/react-query";

import { getAnimeDetail } from "../api/anilist";
import { getAnimeFranchise } from "../services/animeFranchise";
import { groupAnimeFranchise } from "../utils/animeGrouping";

export function useAnimeFranchise(id: number) {
  return useQuery({
    queryKey: ["anime-franchise", id],

    queryFn: async () => {
      const anime = await getAnimeDetail(id);

      if (!anime) {
        throw new Error("Anime wurde nicht gefunden.");
      }

      const franchiseEntries = await getAnimeFranchise(anime);
      const groupedFranchise = groupAnimeFranchise(franchiseEntries);

      return {
        anime,
        franchise: groupedFranchise,
      };
    },

    enabled: Number.isInteger(id) && id > 0,
    staleTime: 1000 * 60 * 10,
    retry: 1,
  });
}
