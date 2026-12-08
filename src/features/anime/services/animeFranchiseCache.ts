import { getAnimeDetail } from "../api/anilist";
import type { AniListRelation } from "../types/anilist";
import type { AnimeFranchiseEntry } from "./animeFranchise";
import { getAnimeFranchise } from "./animeFranchise";
import {
  getStoredAnimeFranchise,
  saveAnimeFranchise,
} from "@/database/animeFranchiseRepository";

const inFlightFranchiseLoads = new Map<number, Promise<void>>();
const inFlightFranchiseRefreshes = new Map<number, Promise<void>>();
const FRANCHISE_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

const INCLUDED_FRANCHISE_RELATIONS: AniListRelation["relationType"][] = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "CONTAINS",
  "SIDE_STORY",
  "OTHER",
];

function hasOutdatedFranchiseRelations(
  entries: AnimeFranchiseEntry[],
): boolean {
  return entries.some(
    (entry) =>
      entry.relationType !== "MAIN" &&
      !INCLUDED_FRANCHISE_RELATIONS.includes(entry.relationType),
  );
}

function isFranchiseRefreshDue(lastCheckedAt: string | null): boolean {
  if (!lastCheckedAt) return true;

  const checkedAt = Date.parse(lastCheckedAt);
  if (!Number.isFinite(checkedAt)) return true;

  return Date.now() - checkedAt >= FRANCHISE_REFRESH_INTERVAL_MS;
}

async function fetchAndSaveFranchise(rootAnimeId: number): Promise<void> {
  const anime = await getAnimeDetail(rootAnimeId);
  if (!anime) {
    throw new Error("Anime wurde bei AniList nicht gefunden.");
  }

  const entries = await getAnimeFranchise(anime);
  // Der Prüfzeitpunkt wird erst nach erfolgreichem vollständigem Laden gespeichert.
  await saveAnimeFranchise(anime, entries, new Date().toISOString());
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
    await fetchAndSaveFranchise(cached?.rootAnimeId ?? animeId);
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

/**
 * Prüft ausschließlich die geöffnete Franchise. Vorhandene lokale Daten
 * bleiben während des Requests nutzbar; bei Fehlern werden sie nicht gelöscht.
 *
 * Rückgabewert: true, wenn AniList erfolgreich neu geladen wurde.
 */
export async function refreshAnimeFranchiseIfStale(
  animeId: number,
): Promise<boolean> {
  const cached = await getStoredAnimeFranchise(animeId);

  if (!cached) {
    await ensureAnimeFranchiseCached(animeId);
    return true;
  }

  const refreshDue =
    hasOutdatedFranchiseRelations(cached.entries) ||
    isFranchiseRefreshDue(cached.lastCheckedAt);

  if (!refreshDue) return false;

  const rootAnimeId = cached.rootAnimeId;
  const existingRequest = inFlightFranchiseRefreshes.get(rootAnimeId);
  if (existingRequest) {
    await existingRequest;
    return true;
  }

  const request = fetchAndSaveFranchise(rootAnimeId);
  inFlightFranchiseRefreshes.set(rootAnimeId, request);

  try {
    await request;
    return true;
  } finally {
    if (inFlightFranchiseRefreshes.get(rootAnimeId) === request) {
      inFlightFranchiseRefreshes.delete(rootAnimeId);
    }
  }
}
