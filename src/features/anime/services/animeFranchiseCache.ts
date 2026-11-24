import { getAnimeDetail } from "../api/anilist";
import { getAnimeFranchise } from "./animeFranchise";
import {
  getStoredAnimeFranchise,
  saveAnimeFranchise,
} from "@/database/animeFranchiseRepository";

/**
 * Stellt sicher, dass die Franchise-Daten eines Anime lokal vorhanden sind.
 * AniList wird nur beim ersten Hinzufügen eines Mitglieds benötigt.
 */
export async function ensureAnimeFranchiseCached(animeId: number): Promise<void> {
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
}
