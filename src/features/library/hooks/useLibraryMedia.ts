import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
    addMedia,
    deleteMedia,
    getAllMedia,
    updateMediaProgress,
    updateMediaStatus,
} from "@/database/mediaRepository";

import type { MediaFilters, MediaStatus, NewMedia } from "@/database/types";

const LIBRARY_QUERY_KEY = ["library-media"];

export function useLibraryMedia(filters: MediaFilters = {}) {
  return useQuery({
    queryKey: [...LIBRARY_QUERY_KEY, filters],
    queryFn: () => getAllMedia(filters),
    staleTime: 1000 * 60,
  });
}

export function useAddLibraryMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (media: NewMedia) => addMedia(media),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      });
    },
  });
}

export function useUpdateLibraryStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: MediaStatus }) =>
      updateMediaStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      });
    },
  });
}

export function useUpdateLibraryProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, progress }: { id: number; progress: number }) =>
      updateMediaProgress(id, progress),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      });
    },
  });
}

export function useDeleteLibraryMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteMedia(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: LIBRARY_QUERY_KEY,
      });
    },
  });
}
