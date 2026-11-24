import { getDatabase } from "./database";

import type {
  AniListAnimeDetail,
  AniListRelatedMedia,
} from "@/features/anime/types/anilist";
import type { AnimeFranchiseEntry } from "@/features/anime/services/animeFranchise";
import type { MediaStatus } from "./types";

interface StoredAnimeRow {
  anilist_id: number;
  title_romaji: string;
  title_english: string | null;
  title_native: string | null;
  cover_large: string;
  cover_medium: string;
  banner_image: string | null;
  description: string | null;
  episodes: number | null;
  average_score: number | null;
  season_year: number | null;
  format: string | null;
  anilist_status: string | null;
  genres_json: string;
  start_date_json: string;
  end_date_json: string;
  studios_json: string;
}

interface StoredEntryRow extends StoredAnimeRow {
  relation_type: string;
}

export interface StoredAnimeFranchise {
  anime: AniListAnimeDetail;
  rootAnimeId: number;
  entries: AnimeFranchiseEntry[];
}

export interface LibraryFranchiseRecord {
  id: string;
  title: string;
  coverImage: string | null;
  source: "anilist";
  externalIds: number[];
  primaryExternalId: number;
  category: "Anime";
  totalTitleCount: number;
  seasonCount: number;
  movieCount: number;
  specialCount: number;
  status: MediaStatus;
}

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function toAnime(row: StoredAnimeRow): AniListAnimeDetail {
  return {
    id: row.anilist_id,
    title: {
      romaji: row.title_romaji,
      english: row.title_english,
      native: row.title_native,
    },
    coverImage: {
      large: row.cover_large,
      medium: row.cover_medium,
    },
    bannerImage: row.banner_image,
    description: row.description,
    episodes: row.episodes,
    averageScore: row.average_score,
    seasonYear: row.season_year,
    format: row.format,
    status: row.anilist_status,
    genres: parseJson<string[]>(row.genres_json, []),
    startDate: parseJson(row.start_date_json, { year: null, month: null, day: null }),
    endDate: parseJson(row.end_date_json, { year: null, month: null, day: null }),
    studios: parseJson(row.studios_json, { nodes: [] }),
  };
}

async function upsertAnime(
  database: Awaited<ReturnType<typeof getDatabase>>,
  media: AniListAnimeDetail | AniListRelatedMedia,
): Promise<void> {
  const detail = media as AniListAnimeDetail;
  const title = media.title;

  await database.runAsync(
    `INSERT INTO anime (
      anilist_id, title_romaji, title_english, title_native,
      cover_large, cover_medium, banner_image, description,
      episodes, average_score, season_year, format, anilist_status,
      genres_json, start_date_json, end_date_json, studios_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(anilist_id) DO UPDATE SET
      title_romaji = excluded.title_romaji,
      title_english = excluded.title_english,
      title_native = excluded.title_native,
      cover_large = excluded.cover_large,
      cover_medium = excluded.cover_medium,
      banner_image = COALESCE(excluded.banner_image, anime.banner_image),
      description = COALESCE(excluded.description, anime.description),
      episodes = excluded.episodes,
      average_score = excluded.average_score,
      season_year = excluded.season_year,
      format = excluded.format,
      anilist_status = excluded.anilist_status,
      genres_json = CASE WHEN excluded.genres_json = '[]' THEN anime.genres_json ELSE excluded.genres_json END,
      start_date_json = excluded.start_date_json,
      end_date_json = excluded.end_date_json,
      studios_json = CASE WHEN excluded.studios_json = '{"nodes":[]}' THEN anime.studios_json ELSE excluded.studios_json END,
      updated_at = CURRENT_TIMESTAMP`,
    media.id,
    title.romaji ?? title.english ?? title.native ?? "Unbekannter Titel",
    title.english,
    title.native,
    media.coverImage.large ?? "",
    media.coverImage.medium ?? "",
    "bannerImage" in media ? media.bannerImage : null,
    media.description,
    media.episodes,
    media.averageScore,
    media.seasonYear,
    media.format,
    media.status,
    JSON.stringify("genres" in media ? media.genres : []),
    JSON.stringify(media.startDate),
    JSON.stringify(media.endDate),
    JSON.stringify(media.studios),
  );
}

/**
 * Speichert die komplette Franchise-Struktur lokal. Bereits gespeicherte
 * Franchise-Mitglieder werden wiederverwendet und nicht doppelt angelegt.
 */
export async function saveAnimeFranchise(
  mainAnime: AniListAnimeDetail,
  entries: AnimeFranchiseEntry[],
): Promise<void> {
  const database = await getDatabase();

  await database.withTransactionAsync(async () => {
    const existing = await database.getFirstAsync<{ id: number }>(
      `SELECT f.id
       FROM franchises f
       JOIN franchise_entries fe ON fe.franchise_id = f.id
       WHERE fe.anilist_id = ?
       LIMIT 1`,
      mainAnime.id,
    );

    if (existing) {
      // Bestehende Franchise-Struktur aktualisieren, statt veraltete
      // AniList-Beziehungen dauerhaft weiterzuverwenden. media_parts bleibt
      // unangetastet, sodass persönliche Status und Fortschritte erhalten bleiben.
      await database.runAsync(
        "UPDATE franchises SET root_anilist_id = ?, title = ?, cover_image = ? WHERE id = ?",
        mainAnime.id,
        mainAnime.title.english ??
          mainAnime.title.romaji ??
          mainAnime.title.native ??
          "Unbekanntes Franchise",
        mainAnime.coverImage.large,
        existing.id,
      );
      await database.runAsync(
        "DELETE FROM franchise_entries WHERE franchise_id = ?",
        existing.id,
      );
    }

    await upsertAnime(database, mainAnime);

    for (const entry of entries) {
      await upsertAnime(database, entry.media);
    }

    const title =
      mainAnime.title.english ??
      mainAnime.title.romaji ??
      mainAnime.title.native ??
      "Unbekanntes Franchise";

    const franchiseId = existing
      ? existing.id
      : (
          await database.runAsync(
            "INSERT INTO franchises (root_anilist_id, title, cover_image) VALUES (?, ?, ?)",
            mainAnime.id,
            title,
            mainAnime.coverImage.large,
          )
        ).lastInsertRowId;

    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];

      await database.runAsync(
        `INSERT OR IGNORE INTO franchise_entries
         (franchise_id, anilist_id, relation_type, position)
         VALUES (?, ?, ?, ?)`,
        franchiseId,
        entry.media.id,
        entry.relationType,
        index,
      );
    }
  });
}

/**
 * Liefert eine lokal gespeicherte Franchise für einen beliebigen Anime darin.
 */
export async function getStoredAnimeFranchise(
  animeId: number,
): Promise<StoredAnimeFranchise | null> {
  const database = await getDatabase();

  const franchise = await database.getFirstAsync<{ id: number; root_anilist_id: number }>(
    `SELECT f.id, f.root_anilist_id
     FROM franchises f
     JOIN franchise_entries fe ON fe.franchise_id = f.id
     WHERE fe.anilist_id = ?
     ORDER BY f.id
     LIMIT 1`,
    animeId,
  );

  if (!franchise) {
    return null;
  }

  const rows = await database.getAllAsync<StoredEntryRow>(
    `SELECT a.*, fe.relation_type
     FROM franchise_entries fe
     JOIN anime a ON a.anilist_id = fe.anilist_id
     WHERE fe.franchise_id = ?
     ORDER BY fe.position ASC`,
    franchise.id,
  );

  const selectedRow = rows.find((row) => row.anilist_id === animeId);
  if (!selectedRow) {
    return null;
  }

  return {
    anime: toAnime(selectedRow),
    rootAnimeId: franchise.root_anilist_id,
    entries: rows.map((row) => ({
      media: toAnime(row),
      relationType:
        row.anilist_id === franchise.root_anilist_id
          ? "MAIN"
          : (row.relation_type as AnimeFranchiseEntry["relationType"]),
    })),
  };
}

/**
 * Liefert ausschließlich Franchises, in denen mindestens ein Anime
 * einen persönlichen Bibliothekseintrag besitzt.
 */
export async function getLibraryFranchises(): Promise<LibraryFranchiseRecord[]> {
  const database = await getDatabase();

  const rows = await database.getAllAsync<{
    franchise_id: number;
    title: string;
    cover_image: string | null;
    root_anilist_id: number;
    anilist_id: number;
    format: string | null;
    saved_status: MediaStatus | null;
  }>(
    `SELECT
       f.id AS franchise_id,
       f.title,
       f.cover_image,
       f.root_anilist_id,
       a.anilist_id,
       a.format,
       mp.status AS saved_status
     FROM franchises f
     JOIN franchise_entries fe ON fe.franchise_id = f.id
     JOIN anime a ON a.anilist_id = fe.anilist_id
     LEFT JOIN media_parts mp
       ON mp.source = 'anilist' AND mp.external_id = a.anilist_id
     ORDER BY f.id, fe.position`,
  );

  const groups = new Map<number, {
    id: number;
    title: string;
    coverImage: string | null;
    rootId: number;
    externalIds: number[];
    formats: string[];
    saved: { id: number; status: MediaStatus }[];
  }>();

  for (const row of rows) {
    let group = groups.get(row.franchise_id);
    if (!group) {
      group = {
        id: row.franchise_id,
        title: row.title,
        coverImage: row.cover_image,
        rootId: row.root_anilist_id,
        externalIds: [],
        formats: [],
        saved: [],
      };
      groups.set(row.franchise_id, group);
    }

    group.externalIds.push(row.anilist_id);
    group.formats.push(row.format ?? "");

    if (row.saved_status) {
      group.saved.push({ id: row.anilist_id, status: row.saved_status });
    }
  }

  const result: LibraryFranchiseRecord[] = [];

  for (const group of groups.values()) {
    if (group.saved.length === 0) {
      continue;
    }

    const allCompleted = group.saved.every((entry) => entry.status === "completed");
    const status: MediaStatus = allCompleted
      ? "completed"
      : group.saved.some((entry) => entry.status === "watching")
        ? "watching"
        : "planned";

    const uniqueIds = [...new Set(group.externalIds)];

    result.push({
      id: "franchise-" + group.id,
      title: group.title,
      coverImage: group.coverImage,
      source: "anilist",
      externalIds: uniqueIds,
      primaryExternalId: group.saved.find((entry) => entry.id === group.rootId)?.id
        ?? group.saved[0].id,
      category: "Anime",
      totalTitleCount: uniqueIds.length,
      seasonCount: group.formats.filter((format) => ["TV", "TV_SHORT"].includes(format)).length,
      movieCount: group.formats.filter((format) => format === "MOVIE").length,
      specialCount: group.formats.filter((format) => ["SPECIAL", "OVA", "ONA"].includes(format)).length,
      status,
    });
  }

  return result;
}

/**
 * Entfernt Franchise-Datensätze erst dann, wenn kein Mitglied mehr
 * einen persönlichen Eintrag in media_parts besitzt.
 */
export async function cleanupUnusedAnimeFranchises(): Promise<void> {
  const database = await getDatabase();

  await database.withTransactionAsync(async () => {
    await database.runAsync(
      `DELETE FROM franchises
       WHERE NOT EXISTS (
         SELECT 1
         FROM franchise_entries fe
         JOIN media_parts mp
           ON mp.source = 'anilist' AND mp.external_id = fe.anilist_id
         WHERE fe.franchise_id = franchises.id
       )`,
    );

    await database.runAsync(
      `DELETE FROM anime
       WHERE NOT EXISTS (
         SELECT 1 FROM franchise_entries fe
         WHERE fe.anilist_id = anime.anilist_id
       )`,
    );
  });
}
