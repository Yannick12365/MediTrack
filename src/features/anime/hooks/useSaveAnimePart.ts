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
      const savedAnime = await addMedia({
        externalId: anime.id,
        source: "anilist",
        title: anime.title,
        category: "Anime",
        coverImage: anime.coverImage,
      });
      const savedPart = await addMediaPart(savedAnime.id, part);

      // Vor dem erfolgreichen Abschluss wird die vollständige Franchise lokal
      // gesichert. Ein API-Fehler darf den persönlichen Eintrag nicht zurückrollen.
      try {
        await ensureAnimeFranchiseCached(anime.id);
      } catch (error) {
        console.warn("Franchise konnte nicht zwischengespeichert werden:", error);
      }

      return { anime: savedAnime, part: savedPart };
    },

    onSuccess: async ({ anime, part }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["saved-anime", anime.external_id] }),
        queryClient.invalidateQueries({ queryKey: ["anime-media-parts", part.media_id] }),
        queryClient.invalidateQueries({ queryKey: ["library-media"] }),
        queryClient.invalidateQueries({ queryKey: ["library-franchises"] }),
        queryClient.invalidateQueries({ queryKey: ["anime-franchise"] }),
      ]);
    },
  });
}
