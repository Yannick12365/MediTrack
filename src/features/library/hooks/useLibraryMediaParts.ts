import { useQuery } from "@tanstack/react-query";

import { getAllMediaParts } from "@/database/mediaPartRepository";

export function useLibraryMediaParts() {
  return useQuery({
    queryKey: ["anime-media-parts"],
    queryFn: getAllMediaParts,
  });
}
