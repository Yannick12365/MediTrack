import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { searchAnime } from "../api/anilist";
import { groupAnimeSearchResults } from "../utils/animeSearchGrouping";

export function useAnimeSearch(search: string, page: number = 1) {
  const normalizedSearch = search.trim();

  return useQuery({
    queryKey: ["anime-search", normalizedSearch, page],
    queryFn: async () => {
      const result = await searchAnime(normalizedSearch, page);

      return {
        ...result,
        media: groupAnimeSearchResults(result.media),
      };
    },
    enabled: normalizedSearch.length >= 2,
    staleTime: 1000 * 60 * 5,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
