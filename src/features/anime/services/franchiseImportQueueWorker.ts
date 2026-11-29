import {
    getFranchiseImportQueueProgress,
    getNextPendingFranchiseImport,
    markFranchiseImportAsCompleted,
    markFranchiseImportAsFailed,
    markFranchiseImportAsProcessing,
    resetProcessingFranchiseImports,
    type FranchiseImportQueueProgress,
} from "@/database/franchiseImportQueueRepository";

import { ensureAnimeFranchiseCached } from "./animeFranchiseCache";

interface ProcessQueueOptions {
  onProgress?: (progress: FranchiseImportQueueProgress) => void;
}

let isRunning = false;

/**
 * Verarbeitet alle offenen Franchise-Importe nacheinander.
 *
 * Die Warteschlange bleibt in SQLite gespeichert und kann dadurch
 * nach einem App-Neustart fortgesetzt werden.
 */
export async function processFranchiseImportQueue(
  options: ProcessQueueOptions = {},
): Promise<FranchiseImportQueueProgress> {
  if (isRunning) {
    return getFranchiseImportQueueProgress();
  }

  isRunning = true;

  const notifyProgress = async () => {
    const progress = await getFranchiseImportQueueProgress();

    try {
      options.onProgress?.(progress);
    } catch (error) {
      console.warn("Fehler beim Aktualisieren des Import-Fortschritts:", error);
    }

    return progress;
  };

  try {
    // Aufträge zurücksetzen, die durch einen App-Abbruch
    // noch den Status "processing" besitzen.
    await resetProcessingFranchiseImports();

    await notifyProgress();

    while (true) {
      const item = await getNextPendingFranchiseImport();

      if (!item) {
        break;
      }

      await markFranchiseImportAsProcessing(item.id);
      await notifyProgress();

      try {
        await ensureAnimeFranchiseCached(item.anilist_id);

        await markFranchiseImportAsCompleted(item.id);
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Unbekannter Fehler beim Franchise-Import.";

        console.error(
          `Franchise-Import für AniList-ID ${item.anilist_id} fehlgeschlagen:`,
          error,
        );

        await markFranchiseImportAsFailed(item.id, errorMessage);
      }

      await notifyProgress();
    }

    return await notifyProgress();
  } finally {
    isRunning = false;
  }
}
