import { Platform } from "react-native";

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

  let backgroundServiceStarted = false;
  let backgroundServiceCompleted = false;

  let backgroundModule:
    | typeof import("../../../../modules/meditrack-background/src/MediTrackBackgroundModule").default
    | null = null;

  const notifyProgress = async () => {
    const progress = await getFranchiseImportQueueProgress();

    try {
      options.onProgress?.(progress);
    } catch (error) {
      console.warn("Fehler beim Aktualisieren des Import-Fortschritts:", error);
    }

    if (backgroundServiceStarted) {
      try {
        await backgroundModule?.updateProgress(
          progress.completed + progress.failed,
          progress.total,
        );
      } catch (error) {
        console.warn(
          "Fehler beim Aktualisieren der Hintergrundbenachrichtigung:",
          error,
        );
      }
    }

    return progress;
  };

  try {
    // Unterbrochene Aufträge wieder freigeben.
    await resetProcessingFranchiseImports();

    const initialProgress = await notifyProgress();

    // Android-Foreground-Service starten.
    if (Platform.OS === "android" && initialProgress.pending > 0) {
      const module =
        await import("../../../../modules/meditrack-background/src/MediTrackBackgroundModule");

      backgroundModule = module.default;

      await backgroundModule.startService(
        "MediTrack",
        "Franchise-Import läuft",
      );

      backgroundServiceStarted = true;

      await notifyProgress();
    }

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

    const finalProgress = await notifyProgress();

    // Abschlussbenachrichtigung anzeigen.
    if (backgroundServiceStarted && backgroundModule) {
      try {
        await backgroundModule.completeService(
          finalProgress.completed,
          finalProgress.failed,
          finalProgress.total,
        );

        backgroundServiceCompleted = true;
      } catch (error) {
        console.warn(
          "Fehler beim Anzeigen der Abschlussbenachrichtigung:",
          error,
        );
      }
    }

    return finalProgress;
  } finally {
    if (
      backgroundServiceStarted &&
      backgroundModule &&
      !backgroundServiceCompleted
    ) {
      try {
        await backgroundModule.stopService();
      } catch (error) {
        console.warn("Fehler beim Beenden des Hintergrunddienstes:", error);
      }
    }

    isRunning = false;
  }
}
