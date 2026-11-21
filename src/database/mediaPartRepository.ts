import { getDatabase } from "./database";

import type {
  MediaPartRecord,
  MediaSource,
  MediaStatus,
  NewMediaPart,
} from "./types";

/**
 * Fügt einen Bestandteil zu einem gespeicherten Anime hinzu.
 * Bereits vorhandene Bestandteile werden nicht doppelt angelegt.
 */
export async function addMediaPart(
  mediaId: number,
  part: NewMediaPart,
): Promise<MediaPartRecord> {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT OR IGNORE INTO media_parts (
      media_id,
      external_id,
      source,
      title,
      format,
      part_type,
      season_year,
      cover_image,
      total_episodes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    mediaId,
    part.externalId,
    part.source,
    part.title,
    part.format ?? null,
    part.partType,
    part.seasonYear ?? null,
    part.coverImage ?? null,
    part.totalEpisodes ?? null,
  );

  const savedPart = await getMediaPartByExternalId(
    part.source,
    part.externalId,
  );

  if (!savedPart) {
    throw new Error("Der Bestandteil konnte nicht gespeichert werden.");
  }

  return savedPart;
}

/**
 * Lädt alle gespeicherten Einzelinhalte.
 */
export async function getAllMediaParts(): Promise<MediaPartRecord[]> {
  const db = await getDatabase();

  return db.getAllAsync<MediaPartRecord>(
    `SELECT * FROM media_parts
     ORDER BY created_at DESC`,
  );
}

/**
 * Lädt alle Bestandteile eines Anime.
 */
export async function getMediaPartsByMediaId(
  mediaId: number,
): Promise<MediaPartRecord[]> {
  const db = await getDatabase();

  return db.getAllAsync<MediaPartRecord>(
    `SELECT * FROM media_parts
     WHERE media_id = ?
     ORDER BY season_year ASC, id ASC`,
    mediaId,
  );
}

/**
 * Sucht einen Bestandteil anhand seiner externen ID.
 */
export async function getMediaPartByExternalId(
  source: MediaSource,
  externalId: number,
): Promise<MediaPartRecord | null> {
  const db = await getDatabase();

  return db.getFirstAsync<MediaPartRecord>(
    `SELECT * FROM media_parts
     WHERE source = ? AND external_id = ?`,
    source,
    externalId,
  );
}

/**
 * Ändert den Status eines Bestandteils.
 */
export async function updateMediaPartStatus(
  id: number,
  status: MediaStatus,
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE media_parts
     SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    status,
    id,
  );
}

/**
 * Aktualisiert den Fortschritt eines Bestandteils.
 */
export async function updateMediaPartProgress(
  id: number,
  progress: number,
): Promise<void> {
  if (!Number.isInteger(progress) || progress < 0) {
    throw new Error("Der Fortschritt muss eine positive ganze Zahl sein.");
  }

  const db = await getDatabase();

  const part = await db.getFirstAsync<MediaPartRecord>(
    "SELECT * FROM media_parts WHERE id = ?",
    id,
  );

  if (!part) {
    throw new Error("Der Bestandteil wurde nicht gefunden.");
  }

  const safeProgress =
    part.total_episodes !== null
      ? Math.min(progress, part.total_episodes)
      : progress;

  const newStatus: MediaStatus =
    part.total_episodes !== null &&
    part.total_episodes > 0 &&
    safeProgress >= part.total_episodes
      ? "completed"
      : safeProgress > 0
        ? "watching"
        : "planned";

  await db.runAsync(
    `UPDATE media_parts
     SET progress = ?, status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    safeProgress,
    newStatus,
    id,
  );
}

/**
 * Entfernt einen Bestandteil aus der persönlichen Liste.
 * Wenn keine weiteren Bestandteile vorhanden sind,
 * wird auch der übergeordnete Anime entfernt.
 */
export async function deleteMediaPart(id: number): Promise<void> {
  const db = await getDatabase();

  const part = await db.getFirstAsync<{ media_id: number }>(
    "SELECT media_id FROM media_parts WHERE id = ?",
    id,
  );

  if (!part) {
    throw new Error("Der Bestandteil wurde nicht gefunden.");
  }

  await db.runAsync("DELETE FROM media_parts WHERE id = ?", id);

  const remainingParts = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) AS count FROM media_parts WHERE media_id = ?",
    part.media_id,
  );

  if (remainingParts && remainingParts.count === 0) {
    await db.runAsync("DELETE FROM media WHERE id = ?", part.media_id);
  }
}

/**
 * Speichert Status und Fortschritt eines Bestandteils gemeinsam.
 */
export async function updateMediaPart(
  id: number,
  status: MediaStatus,
  progress: number,
): Promise<void> {
  if (!Number.isInteger(progress) || progress < 0) {
    throw new Error("Der Fortschritt muss eine positive ganze Zahl sein.");
  }

  const db = await getDatabase();

  const part = await db.getFirstAsync<MediaPartRecord>(
    "SELECT * FROM media_parts WHERE id = ?",
    id,
  );

  if (!part) {
    throw new Error("Der Bestandteil wurde nicht gefunden.");
  }

  let safeProgress = progress;

  if (status === "planned") {
    safeProgress = 0;
  }

  if (status === "completed" && part.total_episodes !== null) {
    safeProgress = part.total_episodes;
  }

  if (status === "watching" && part.total_episodes !== null) {
    safeProgress = Math.min(progress, part.total_episodes);
  }

  await db.runAsync(
    `UPDATE media_parts
     SET status = ?, progress = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    status,
    safeProgress,
    id,
  );
}
