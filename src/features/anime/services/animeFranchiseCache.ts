import { getAnimeDetail } from "../api/anilist";
import { getAnimeFranchise } from "./animeFranchise";
import {
  getStoredAnimeFranchise,
  saveAnimeFranchise,
} from "@/database/animeFranchiseRepository";

/**
 * Parallele Aufrufe für dieselbe AniList-ID teilen sich denselben Promise.
 * Dadurch starten Detailseite und Speichervorgang keinen doppelten Crawl.
 */
const inFlightFranchiseLoads = new Map<number, Promise<void>>();

export function ensureAnimeFranchiseCached(animeId: number): Promise<void> {
  const existingRequest = inFlightFranchiseLoads.get(animeId);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    const cached = await getStoredAnimeFranchise(animeId);
    if (cached) {
      return;
    }

    const anime = await getAnimeDetail(animeId);
    if (!anime) {
      throw new Error("Anime wurde bei AniList nicht gefunden.");
    }

    const entries = await getAnimeFranchise(anime);
    await saveAnimeFranchise(anime, entries);
  })();

  inFlightFranchiseLoads.set(animeId, request);

  void request.finally(() => {
    if (inFlightFranchiseLoads.get(animeId) === request) {
      inFlightFranchiseLoads.delete(animeId);
    }
  }).catch(() => {
    // Der ursprüngliche Promise bleibt für den Aufrufer weiterhin ablehnend.
    // Dieser Handler verhindert lediglich eine unbehandelte finally-Ablehnung.
  });

  return request;
}
