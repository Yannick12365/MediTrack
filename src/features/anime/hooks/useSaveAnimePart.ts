import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addMediaPart } from "@/database/mediaPartRepository";
import { addMedia } from "@/database/mediaRepository";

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

      return {
        anime: savedAnime,
        part: savedPart,
      };
    },

    onSuccess: async ({ anime, part }) => {
      // Gespeicherten Anime neu laden
      await queryClient.invalidateQueries({
        queryKey: ["saved-anime", anime.external_id],
      });

      // Gespeicherte Staffeln und Inhalte neu laden
      await queryClient.invalidateQueries({
        queryKey: ["anime-media-parts", part.media_id],
      });

      // Meine Liste neu laden
      await queryClient.invalidateQueries({
        queryKey: ["library-media"],
      });
    },
  });
}
