import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addMedia,
  deleteMedia,
  getAllMedia,
  getMediaByExternalId,
  updateMediaProgress,
  updateMediaStatus,
} from "@/database/mediaRepository";

import type { MediaFilters, MediaStatus, NewMedia } from "@/database/types";

const LIBRARY_QUERY_KEY = ["library-media"];

/**
 * Lädt die persönliche Liste.
 */
export function useLibraryMedia(filters: MediaFilters = {}) {
  return useQuery({
    queryKey: [...LIBRARY_QUERY_KEY, filters],
    queryFn: () => getAllMedia(filters),
  });
}

/**
 * Prüft, ob ein einzelner Inhalt bereits gespeichert wurde.
 */
export function useIsMediaInLibrary(
  source: "anilist" | "tmdb",
  externalId: number,
) {
  return useQuery({
    queryKey: [...LIBRARY_QUERY_KEY, "external", source, externalId],
    queryFn: () => getMediaByExternalId(source, externalId),
  });
}

/**
 * Fügt einen einzelnen Inhalt zur Liste hinzu.
 */
export function useAddLibraryMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (media: NewMedia) => addMedia(media),
    onSuccess: async (savedMedia) => {
      await queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      });

      queryClient.setQueryData(
        [
          ...LIBRARY_QUERY_KEY,
          "external",
          savedMedia.source,
          savedMedia.external_id,
        ],
        savedMedia,
      );
    },
  });
}

/**
 * Ändert den Status eines Eintrags.
 */
export function useUpdateLibraryStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: MediaStatus }) =>
      updateMediaStatus(id, status),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      }),
  });
}

/**
 * Aktualisiert den Fortschritt eines Eintrags.
 */
export function useUpdateLibraryProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, progress }: { id: number; progress: number }) =>
      updateMediaProgress(id, progress),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      }),
  });
}

/**
 * Entfernt einen Eintrag aus der persönlichen Liste.
 */
export function useDeleteLibraryMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteMedia(id),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      }),
  });
}
