import { Platform } from "react-native";

import {
  createFranchiseImportResumeBatch,
  getFranchiseImportQueueProgress,
  getNextPendingFranchiseImport,
  markFranchiseImportAsCompleted,
  markFranchiseImportAsFailed,
  markFranchiseImportAsProcessing,
  resetProcessingFranchiseImports,
  type FranchiseImportQueueProgress,
} from "@/database/franchiseImportQueueRepository";

import { queryClient } from "@/lib/queryClient";
import { ensureAnimeFranchiseCached } from "./animeFranchiseCache";

interface ProcessQueueOptions {
  batchId?: string;
  onProgress?: (progress: FranchiseImportQueueProgress) => void;
}

let activeRun: Promise<FranchiseImportQueueProgress> | null = null;

export function processFranchiseImportQueue(
  options: ProcessQueueOptions = {},
): Promise<FranchiseImportQueueProgress> {
  if (activeRun) {
    return activeRun.then(() => processFranchiseImportQueue(options));
  }

  const run = runFranchiseImportQueue(options);
  activeRun = run;

  return run.finally(() => {
    if (activeRun === run) {
      activeRun = null;
    }
  });
}

async function runFranchiseImportQueue(
  options: ProcessQueueOptions,
): Promise<FranchiseImportQueueProgress> {
  let backgroundServiceStarted = false;
  let backgroundServiceCompleted = false;
  let backgroundModule:
    | typeof import("../../../../modules/meditrack-background/src/MediTrackBackgroundModule").default
    | null = null;

  // Bei einem App-Neustart werden alle noch offenen Aufträge in einen
  // eigenen Batch verschoben. So zählen alte abgeschlossene Einträge nicht
  // mehr in den Fortschritt der aktuellen Wiederaufnahme hinein.
  const batchId =
    options.batchId ?? (await createFranchiseImportResumeBatch()).batchId;

  const getProgress = () =>
    getFranchiseImportQueueProgress(batchId);

  const notifyProgress = async () => {
    const progress = await getProgress();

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
    await resetProcessingFranchiseImports(batchId);
    const initialProgress = await notifyProgress();

    if (Platform.OS === "android" && initialProgress.pending > 0) {
      const module =
        await import("../../../../modules/meditrack-background/src/MediTrackBackgroundModule");
      backgroundModule = module.default;

      await backgroundModule.startService(
        "MediTrack – Franchise-Daten werden geladen",
        "Der CSV-Import ist abgeschlossen. Deine persönliche Anime-Liste ist bereits verfügbar.",
      );
      backgroundServiceStarted = true;
      await notifyProgress();
    }

    while (true) {
      const item = await getNextPendingFranchiseImport(batchId);
      if (!item) break;

      await markFranchiseImportAsProcessing(item.id);
      await notifyProgress();

      try {
        await ensureAnimeFranchiseCached(item.anilist_id);
        await markFranchiseImportAsCompleted(item.id);

        // Die Daten liegen jetzt dauerhaft in SQLite. Die Bibliotheksabfrage
        // wird invalidiert, damit eine geöffnete Franchise-Ansicht neue
        // Einträge sofort nachlädt. Ohne aktiven Screen bleibt sie stale und
        // wird beim nächsten Öffnen automatisch erneut ausgeführt.
        void queryClient
          .invalidateQueries({ queryKey: ["library-franchises"] })
          .catch((error: unknown) => {
            console.warn(
              "Franchise-Liste konnte nicht aktualisiert werden:",
              error,
            );
          });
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

    if (backgroundServiceStarted && backgroundModule) {
      try {
        await backgroundModule.completeService(
          finalProgress.completed,
          finalProgress.failed,
          finalProgress.total,
        );
        backgroundServiceCompleted = true;
      } catch (error) {
        console.warn("Fehler beim Anzeigen der Abschlussbenachrichtigung:", error);
      }
    }

    return finalProgress;
  } finally {
    if (backgroundServiceStarted && backgroundModule && !backgroundServiceCompleted) {
      try {
        await backgroundModule.stopService();
      } catch (error) {
        console.warn("Fehler beim Beenden des Hintergrunddienstes:", error);
      }
    }
  }
}
