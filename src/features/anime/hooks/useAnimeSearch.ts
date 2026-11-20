import { useQuery } from "@tanstack/react-query";

import { searchAnime } from "../api/anilist";

export function useAnimeSearch(search: string, page: number = 1) {
  const normalizedSearch = search.trim();

  return useQuery({
    queryKey: ["anime-search", normalizedSearch, page],

    queryFn: () => searchAnime(normalizedSearch, page),

    enabled: normalizedSearch.length >= 2,

    staleTime: 1000 * 60 * 5,
  });
}
