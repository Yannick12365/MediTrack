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
      await queryClient.invalidateQueries({
        queryKey: ["anime-media-parts", anime.id],
      });

      await queryClient.invalidateQueries({
        queryKey: ["anime-media-parts", part.media_id],
      });

      await queryClient.invalidateQueries({
        queryKey: ["library-media"],
      });
    },
  });
}
