import { getDatabase } from "./database";

import type { MediaFilters, MediaRecord, MediaStatus, NewMedia } from "./types";

/**
 * Fügt einen Titel zur persönlichen Liste hinzu.
 * Bereits vorhandene Titel werden nicht doppelt gespeichert.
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
      total_episodes
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    media.externalId,
    media.source,
    media.title,
    media.category,
    media.coverImage ?? null,
    media.totalEpisodes ?? null,
  );

  const savedMedia = await db.getFirstAsync<MediaRecord>(
    `SELECT * FROM media
     WHERE source = ? AND external_id = ?`,
    media.source,
    media.externalId,
  );

  if (!savedMedia) {
    throw new Error("Der Titel konnte nicht gespeichert werden.");
  }

  return savedMedia;
}

/**
 * Lädt alle gespeicherten Titel.
 * Kategorie und Status können optional als Filter angegeben werden.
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
 * Lädt einen einzelnen Titel anhand seiner internen Datenbank-ID.
 */
export async function getMediaById(id: number): Promise<MediaRecord | null> {
  const db = await getDatabase();

  return db.getFirstAsync<MediaRecord>("SELECT * FROM media WHERE id = ?", id);
}

/**
 * Ändert den Status eines Titels.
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
 * Aktualisiert den Fortschritt eines Titels.
 */
export async function updateMediaProgress(
  id: number,
  progress: number,
): Promise<void> {
  if (!Number.isInteger(progress) || progress < 0) {
    throw new Error("Der Fortschritt muss eine positive ganze Zahl sein.");
  }

  const db = await getDatabase();

  await db.runAsync(
    `UPDATE media
     SET progress = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    progress,
    id,
  );
}

/**
 * Entfernt einen Titel anhand seiner internen Datenbank-ID.
 */
export async function deleteMedia(id: number): Promise<void> {
  const db = await getDatabase();

  await db.runAsync("DELETE FROM media WHERE id = ?", id);
}
