import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Network from "expo-network";

import { getStoredAnimeFranchise } from "@/database/animeFranchiseRepository";
import type { StoredAnimeFranchise } from "@/database/animeFranchiseRepository";
import {
  ensureAnimeFranchiseCached,
  refreshAnimeFranchise,
  refreshAnimeFranchiseIfStale,
} from "../services/animeFranchiseCache";
import { groupAnimeFranchise } from "../utils/animeGrouping";

function toAnimeFranchiseData(stored: StoredAnimeFranchise) {
  const rootAnime =
    stored.entries.find((entry) => entry.media.id === stored.rootAnimeId)
      ?.media ?? stored.anime;

  return {
    anime: stored.anime,
    rootAnime,
    franchise: groupAnimeFranchise(stored.entries),
    lastCheckedAt: stored.lastCheckedAt,
  };
}

export function useAnimeFranchise(id: number) {
  const queryClient = useQueryClient();
  const queryKey = ["anime-franchise", id];
  const [isManuallyRefreshing, setIsManuallyRefreshing] = useState(false);
  const [manualRefreshError, setManualRefreshError] = useState<string | null>(
    null,
  );
  const [manualRefreshSuccess, setManualRefreshSuccess] = useState(false);
  const manualRefreshSuccessTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(
    () => () => {
      if (manualRefreshSuccessTimeout.current) {
        clearTimeout(manualRefreshSuccessTimeout.current);
      }
    },
    [],
  );

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      // Zuerst SQLite lesen. Eine vorhandene Franchise wird sofort angezeigt.
      let stored = await getStoredAnimeFranchise(id);

      // Nur beim tatsächlichen Fehlen lokaler Daten ist der erste API-Load nötig.
      if (!stored) {
        await ensureAnimeFranchiseCached(id);
        stored = await getStoredAnimeFranchise(id);
      }

      if (!stored) {
        throw new Error("Die Anime-Franchise konnte nicht lokal gespeichert werden.");
      }

      return toAnimeFranchiseData(stored);
    },
    enabled: Number.isInteger(id) && id > 0,
    // Die dauerhafte AniList-Frische wird über franchises.last_checked_at gesteuert.
    staleTime: Infinity,
    retry: false,
  });

  const refreshManually = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0 || isManuallyRefreshing) return;

    if (manualRefreshSuccessTimeout.current) {
      clearTimeout(manualRefreshSuccessTimeout.current);
      manualRefreshSuccessTimeout.current = null;
    }

    setIsManuallyRefreshing(true);
    setManualRefreshError(null);
    setManualRefreshSuccess(false);

    try {
      const networkState = await Network.getNetworkStateAsync();
      const isOffline =
        networkState.isConnected === false ||
        networkState.isInternetReachable === false;

      if (isOffline) {
        // Die Meldung soll beim erneuten Versuch kurz verschwinden.
        await new Promise((resolve) => setTimeout(resolve, 350));
        setManualRefreshError("Keine Internetverbindung erkannt.");
        return;
      }

      await refreshAnimeFranchise(id);

      const stored = await getStoredAnimeFranchise(id);
      if (!stored) {
        throw new Error("Die aktualisierte Franchise wurde nicht lokal gefunden.");
      }

      queryClient.setQueryData(queryKey, toAnimeFranchiseData(stored));
      setManualRefreshSuccess(true);
      manualRefreshSuccessTimeout.current = setTimeout(() => {
        setManualRefreshSuccess(false);
        manualRefreshSuccessTimeout.current = null;
      }, 3000);
    } catch (error: unknown) {
      console.warn("Manuelle Franchise-Aktualisierung fehlgeschlagen:", error);
      setManualRefreshError(
        "Aktualisierung fehlgeschlagen. Bitte versuche es erneut.",
      );
    } finally {
      setIsManuallyRefreshing(false);
    }
  }, [id, isManuallyRefreshing, queryClient]);

  useFocusEffect(
    useCallback(() => {
      if (!query.data || !Number.isInteger(id) || id <= 0) return;

      let isActive = true;

      void refreshAnimeFranchiseIfStale(id)
        .then(async (wasRefreshed) => {
          if (!wasRefreshed || !isActive) return;

          const stored = await getStoredAnimeFranchise(id);
          if (!stored || !isActive) return;

          queryClient.setQueryData(queryKey, toAnimeFranchiseData(stored));
        })
        .catch((error: unknown) => {
          // Ein API-Fehler darf die bereits angezeigten lokalen Daten nicht entfernen.
          console.warn("Automatische Franchise-Aktualisierung fehlgeschlagen:", error);
        });

      return () => {
        isActive = false;
      };
    }, [id, query.data, queryClient]),
  );

  return {
    ...query,
    refreshManually,
    isManuallyRefreshing,
    manualRefreshError,
    manualRefreshSuccess,
  };
}
