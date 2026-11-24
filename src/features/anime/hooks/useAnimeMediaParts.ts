import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addMediaPart,
  deleteMediaPart,
  getMediaPartsByMediaId,
  getMediaPartByExternalId,
  updateMediaPart,
  updateMediaPartProgress,
  updateMediaPartStatus,
} from "@/database/mediaPartRepository";

import { getMediaByExternalId } from "@/database/mediaRepository";
import type { MediaStatus, NewMediaPart } from "@/database/types";

const ANIME_PARTS_QUERY_KEY = ["anime-media-parts"];

async function invalidateAnimeLibrary(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ANIME_PARTS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: ["library-media"] }),
    queryClient.invalidateQueries({ queryKey: ["library-franchises"] }),
    queryClient.invalidateQueries({ queryKey: ["saved-anime"] }),
    queryClient.invalidateQueries({ queryKey: ["anime-franchise"] }),
  ]);
}

/**
 * Ermittelt den gespeicherten Haupteintrag eines Anime.
 */
export function useSavedAnime(animeId: number) {
  return useQuery({
    queryKey: ["saved-anime", animeId],
    queryFn: () => getMediaByExternalId("anilist", animeId),
    enabled: Number.isInteger(animeId) && animeId > 0,
  });
}

/**
 * Sucht einen gespeicherten Bestandteil direkt über seine AniList-ID.
 * Die Suche ist unabhängig davon, welchem lokalen Haupteintrag die Staffel
 * zugeordnet wurde.
 */
export function useSavedAnimeMediaPart(externalId: number) {
  return useQuery({
    queryKey: [...ANIME_PARTS_QUERY_KEY, "external", "anilist", externalId],
    queryFn: () => getMediaPartByExternalId("anilist", externalId),
    enabled: Number.isInteger(externalId) && externalId > 0,
  });
}

/**
 * Lädt alle gespeicherten Bestandteile eines Anime.
 */
export function useAnimeMediaParts(mediaId: number | null) {
  return useQuery({
    queryKey: [...ANIME_PARTS_QUERY_KEY, mediaId],
    queryFn: () => getMediaPartsByMediaId(mediaId!),
    enabled: mediaId !== null && mediaId > 0,
  });
}

/**
 * Speichert einen Anime-Bestandteil.
 */
export function useAddAnimeMediaPart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mediaId, part }: { mediaId: number; part: NewMediaPart }) =>
      addMediaPart(mediaId, part),

    onSuccess: async (savedPart) => {
      await queryClient.invalidateQueries({
        queryKey: [...ANIME_PARTS_QUERY_KEY, savedPart.media_id],
      });
      await invalidateAnimeLibrary(queryClient);
    },
  });
}

/**
 * Ändert den Status eines Anime-Bestandteils.
 */
export function useUpdateAnimeMediaPartStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: MediaStatus }) =>
      updateMediaPartStatus(id, status),

    onSuccess: () => invalidateAnimeLibrary(queryClient),
  });
}

/**
 * Aktualisiert den Fortschritt eines Anime-Bestandteils.
 */
export function useUpdateAnimeMediaPartProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, progress }: { id: number; progress: number }) =>
      updateMediaPartProgress(id, progress),

    onSuccess: () => invalidateAnimeLibrary(queryClient),
  });
}

/**
 * Aktualisiert Status und Fortschritt gemeinsam.
 */
export function useUpdateAnimeMediaPart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
      progress,
    }: {
      id: number;
      status: MediaStatus;
      progress: number;
    }) => updateMediaPart(id, status, progress),

    onSuccess: () => invalidateAnimeLibrary(queryClient),
  });
}

/**
 * Entfernt einen Anime-Bestandteil.
 */
export function useDeleteAnimeMediaPart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteMediaPart(id),

    onSuccess: () => invalidateAnimeLibrary(queryClient),
  });
}
