import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addMediaPart } from "@/database/mediaPartRepository";
import { addMedia } from "@/database/mediaRepository";
import { ensureAnimeFranchiseCached } from "@/features/anime/services/animeFranchiseCache";

import type { NewMediaPart } from "@/database/types";

interface SaveAnimePartInput {
  anime: {
    id: number;
    title: string;
    coverImage: string;
  };
  part: NewMediaPart;
}

export function useSaveAnimePart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ anime, part }: SaveAnimePartInput) => {
      // Die Franchise-Daten werden nur beim ersten Speichern eines Mitglieds
      // über AniList geladen und danach ausschließlich lokal verwendet.
      await ensureAnimeFranchiseCached(anime.id);

      const savedAnime = await addMedia({
        externalId: anime.id,
        source: "anilist",
        title: anime.title,
        category: "Anime",
        coverImage: anime.coverImage,
      });

      const savedPart = await addMediaPart(savedAnime.id, part);

      return {
        anime: savedAnime,
        part: savedPart,
      };
    },

    onSuccess: async ({ anime, part }) => {
      await queryClient.invalidateQueries({
        queryKey: ["saved-anime", anime.external_id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["anime-media-parts", part.media_id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["library-media"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["library-franchises"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["anime-franchise"],
      });
    },
  });
}
