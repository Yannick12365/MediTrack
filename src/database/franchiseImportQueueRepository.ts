import { getDatabase } from "./database";

export type FranchiseImportStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export interface FranchiseImportQueueItem {
  id: number;
  anilist_id: number;
  status: FranchiseImportStatus;
  attempts: number;
  last_error: string | null;
}

export interface FranchiseImportQueueProgress {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

/**
 * Fügt AniList-IDs zur Import-Warteschlange hinzu.
 * Bereits vorhandene IDs werden nicht doppelt eingefügt.
 */
export async function addAnimeIdsToFranchiseQueue(
  animeIds: number[],
): Promise<void> {
  const database = await getDatabase();

  const uniqueIds = [...new Set(animeIds)].filter(
    (id) => Number.isInteger(id) && id > 0,
  );

  await database.withTransactionAsync(async () => {
    for (const animeId of uniqueIds) {
      await database.runAsync(
        `INSERT OR IGNORE INTO franchise_import_queue (anilist_id)
         VALUES (?)`,
        animeId,
      );
    }
  });
}

/**
 * Holt den nächsten offenen Eintrag aus der Warteschlange.
 */
export async function getNextPendingFranchiseImport(): Promise<FranchiseImportQueueItem | null> {
  const database = await getDatabase();

  return database.getFirstAsync<FranchiseImportQueueItem>(
    `SELECT *
     FROM franchise_import_queue
     WHERE status = 'pending'
     ORDER BY id ASC
     LIMIT 1`,
  );
}

/**
 * Markiert einen Eintrag als in Bearbeitung.
 */
export async function markFranchiseImportAsProcessing(
  id: number,
): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'processing',
         attempts = attempts + 1,
         last_error = NULL,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    id,
  );
}

/**
 * Markiert einen Eintrag als erfolgreich verarbeitet.
 */
export async function markFranchiseImportAsCompleted(
  id: number,
): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'completed',
         last_error = NULL,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    id,
  );
}

/**
 * Markiert einen fehlgeschlagenen Eintrag.
 */
export async function markFranchiseImportAsFailed(
  id: number,
  error: string,
): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'failed',
         last_error = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    error,
    id,
  );
}

/**
 * Setzt unterbrochene Einträge zurück.
 * Wird später beim Start des Hintergrunddienstes benötigt.
 */
export async function resetProcessingFranchiseImports(): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'pending',
         updated_at = CURRENT_TIMESTAMP
     WHERE status = 'processing'`,
  );
}

/**
 * Liefert den aktuellen Gesamtfortschritt der Warteschlange.
 */
export async function getFranchiseImportQueueProgress(): Promise<FranchiseImportQueueProgress> {
  const database = await getDatabase();

  const result = await database.getFirstAsync<{
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  }>(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
       SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed
     FROM franchise_import_queue`,
  );

  return {
    total: result?.total ?? 0,
    pending: result?.pending ?? 0,
    processing: result?.processing ?? 0,
    completed: result?.completed ?? 0,
    failed: result?.failed ?? 0,
  };
}
