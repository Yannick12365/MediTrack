import { getDatabase } from "./database";

import type { MediaFilters, MediaRecord, MediaStatus, NewMedia } from "./types";

/**
 * Fügt einen einzelnen Inhalt zur persönlichen Liste hinzu.
 * Bereits vorhandene Inhalte werden nicht doppelt gespeichert.
 */
export async function addMedia(media: NewMedia): Promise<MediaRecord> {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT OR IGNORE INTO media (
      external_id,
      source,
      title,
      category,
      cover_image,
      format,
      part_type,
      season_year,
      total_episodes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    media.externalId,
    media.source,
    media.title,
    media.category,
    media.coverImage ?? null,
    media.format ?? null,
    media.partType ?? "other",
    media.seasonYear ?? null,
    media.totalEpisodes ?? null,
  );

  const savedMedia = await getMediaByExternalId(media.source, media.externalId);

  if (!savedMedia) {
    throw new Error("Der Inhalt konnte nicht gespeichert werden.");
  }

  return savedMedia;
}

/**
 * Lädt alle gespeicherten Inhalte.
 */
export async function getAllMedia(
  filters: MediaFilters = {},
): Promise<MediaRecord[]> {
  const db = await getDatabase();

  const conditions: string[] = [];
  const parameters: (string | number)[] = [];

  if (filters.category) {
    conditions.push("category = ?");
    parameters.push(filters.category);
  }

  if (filters.status) {
    conditions.push("status = ?");
    parameters.push(filters.status);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  return db.getAllAsync<MediaRecord>(
    `SELECT * FROM media
     ${whereClause}
     ORDER BY created_at DESC`,
    ...parameters,
  );
}

/**
 * Lädt einen Inhalt anhand seiner internen Datenbank-ID.
 */
export async function getMediaById(id: number): Promise<MediaRecord | null> {
  const db = await getDatabase();

  return db.getFirstAsync<MediaRecord>("SELECT * FROM media WHERE id = ?", id);
}

/**
 * Sucht einen Inhalt anhand seiner externen ID und Datenquelle.
 */
export async function getMediaByExternalId(
  source: "anilist" | "tmdb",
  externalId: number,
): Promise<MediaRecord | null> {
  const db = await getDatabase();

  return db.getFirstAsync<MediaRecord>(
    `SELECT * FROM media
     WHERE source = ? AND external_id = ?`,
    source,
    externalId,
  );
}

/**
 * Ändert den Status eines Inhalts.
 */
export async function updateMediaStatus(
  id: number,
  status: MediaStatus,
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE media
     SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    status,
    id,
  );
}

/**
 * Aktualisiert den Fortschritt eines Inhalts.
 * Bei Erreichen der letzten Folge wird automatisch abgeschlossen.
 */
export async function updateMediaProgress(
  id: number,
  progress: number,
): Promise<void> {
  if (!Number.isInteger(progress) || progress < 0) {
    throw new Error("Der Fortschritt muss eine positive ganze Zahl sein.");
  }

  const db = await getDatabase();
  const media = await getMediaById(id);

  if (!media) {
    throw new Error("Der Inhalt wurde nicht gefunden.");
  }

  const safeProgress =
    media.total_episodes !== null
      ? Math.min(progress, media.total_episodes)
      : progress;

  const newStatus: MediaStatus =
    media.total_episodes !== null &&
    media.total_episodes > 0 &&
    safeProgress >= media.total_episodes
      ? "completed"
      : safeProgress > 0
        ? "watching"
        : "planned";

  await db.runAsync(
    `UPDATE media
     SET progress = ?, status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    safeProgress,
    newStatus,
    id,
  );
}

/**
 * Entfernt einen einzelnen Inhalt aus der persönlichen Liste.
 */
export async function deleteMedia(id: number): Promise<void> {
  const db = await getDatabase();

  await db.runAsync("DELETE FROM media WHERE id = ?", id);
}
