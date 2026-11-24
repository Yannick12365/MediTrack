import { getAnimeDetail } from "../api/anilist";
import type { AniListRelation } from "../types/anilist";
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

const INCLUDED_FRANCHISE_RELATIONS: AniListRelation["relationType"][] = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "CONTAINS",
  "SIDE_STORY",
];

function hasOutdatedFranchiseRelations(
  entries: Awaited<ReturnType<typeof getStoredAnimeFranchise>> extends infer T
    ? T extends { entries: infer E } ? E : never
    : never,
): boolean {
  return entries.some(
    (entry) =>
      entry.relationType !== "MAIN" &&
      !INCLUDED_FRANCHISE_RELATIONS.includes(entry.relationType),
  );
}

export function ensureAnimeFranchiseCached(animeId: number): Promise<void> {
  const existingRequest = inFlightFranchiseLoads.get(animeId);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    const cached = await getStoredAnimeFranchise(animeId);
    if (cached && !hasOutdatedFranchiseRelations(cached.entries)) {
      return;
    }

    // Bei veralteten Cache-Daten vom ursprünglichen Franchise-Haupteintrag
    // aus neu aufbauen. So bleiben bestehende persönliche Einträge erhalten.
    const anime = await getAnimeDetail(cached?.rootAnimeId ?? animeId);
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
