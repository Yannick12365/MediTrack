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
  batch_id: string | null;
}

export interface FranchiseImportQueueProgress {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

export interface FranchiseImportBatch {
  batchId: string;
  total: number;
}

function createBatchId(): string {
  return `franchise-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function addAnimeIdsToFranchiseQueue(
  animeIds: number[],
): Promise<FranchiseImportBatch> {
  const database = await getDatabase();
  const uniqueIds = [...new Set(animeIds)].filter(
    (id) => Number.isInteger(id) && id > 0,
  );
  const batchId = createBatchId();

  await database.withTransactionAsync(async () => {
    for (const animeId of uniqueIds) {
      await database.runAsync(
        `INSERT OR IGNORE INTO franchise_import_queue (anilist_id, batch_id)
         VALUES (?, ?)`,
        animeId,
        batchId,
      );

      await database.runAsync(
        `UPDATE franchise_import_queue
         SET batch_id = ?,
             status = CASE WHEN status = 'failed' THEN 'pending' ELSE status END,
             last_error = CASE WHEN status = 'failed' THEN NULL ELSE last_error END,
             updated_at = CURRENT_TIMESTAMP
         WHERE anilist_id = ?
           AND status IN ('pending', 'failed')`,
        batchId,
        animeId,
      );
    }
  });

  const count = await database.getFirstAsync<{ total: number }>(
    "SELECT COUNT(*) AS total FROM franchise_import_queue WHERE batch_id = ?",
    batchId,
  );

  return { batchId, total: count?.total ?? 0 };
}

/**
 * Erstellt beim App-Start einen eigenen Batch für alle noch offenen Aufträge.
 * Bereits abgeschlossene oder fehlgeschlagene Einträge früherer Läufe werden
 * dadurch nicht in den Fortschritt der Wiederaufnahme eingerechnet.
 */
export async function createFranchiseImportResumeBatch(): Promise<FranchiseImportBatch> {
  const database = await getDatabase();
  const batchId = createBatchId();
  let total = 0;

  await database.withTransactionAsync(async () => {
    await database.runAsync(
      `UPDATE franchise_import_queue
       SET batch_id = ?,
           status = 'pending',
           updated_at = CURRENT_TIMESTAMP
       WHERE status IN ('pending', 'processing')`,
      batchId,
    );

    const count = await database.getFirstAsync<{ total: number }>(
      "SELECT COUNT(*) AS total FROM franchise_import_queue WHERE batch_id = ?",
      batchId,
    );

    total = count?.total ?? 0;
  });

  return { batchId, total };
}

export async function getNextPendingFranchiseImport(
  batchId?: string,
): Promise<FranchiseImportQueueItem | null> {
  const database = await getDatabase();

  if (batchId) {
    return database.getFirstAsync<FranchiseImportQueueItem>(
      `SELECT * FROM franchise_import_queue
       WHERE status = 'pending' AND batch_id = ?
       ORDER BY id ASC LIMIT 1`,
      batchId,
    );
  }

  return database.getFirstAsync<FranchiseImportQueueItem>(
    `SELECT * FROM franchise_import_queue
     WHERE status = 'pending' ORDER BY id ASC LIMIT 1`,
  );
}

export async function markFranchiseImportAsProcessing(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'processing', attempts = attempts + 1,
         last_error = NULL, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    id,
  );
}

export async function markFranchiseImportAsCompleted(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'completed', last_error = NULL,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    id,
  );
}

export async function markFranchiseImportAsFailed(
  id: number,
  error: string,
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'failed', last_error = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    error,
    id,
  );
}

export async function resetProcessingFranchiseImports(
  batchId?: string,
): Promise<void> {
  const database = await getDatabase();

  if (batchId) {
    await database.runAsync(
      `UPDATE franchise_import_queue
       SET status = 'pending', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'processing' AND batch_id = ?`,
      batchId,
    );
    return;
  }

  await database.runAsync(
    `UPDATE franchise_import_queue
     SET status = 'pending', updated_at = CURRENT_TIMESTAMP
     WHERE status = 'processing'`,
  );
}

export async function getFranchiseImportQueueProgress(
  batchId?: string,
): Promise<FranchiseImportQueueProgress> {
  const database = await getDatabase();
  const whereClause = batchId ? "WHERE batch_id = ?" : "";

  const result = await database.getFirstAsync<FranchiseImportQueueProgress>(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
       COALESCE(SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END), 0) AS processing,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
       COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) AS failed
     FROM franchise_import_queue ${whereClause}`,
    ...(batchId ? [batchId] : []),
  );

  return {
    total: result?.total ?? 0,
    pending: result?.pending ?? 0,
    processing: result?.processing ?? 0,
    completed: result?.completed ?? 0,
    failed: result?.failed ?? 0,
  };
}
