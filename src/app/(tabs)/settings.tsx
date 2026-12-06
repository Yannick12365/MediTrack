import ScreenContainer from "@/components/layout/ScreenContainer";
import SectionHeader from "@/components/layout/SectionHeader";
import AppIcon from "@/components/ui/AppIcon";
import type { IconName } from "@/constants/icons";
import { exportDatabaseToCsv, importDatabaseFromCsv } from "@/database/csv";
import { processFranchiseImportQueue } from "@/features/anime/services/franchiseImportQueueWorker";
import { colors } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import { requestBackgroundImportNotificationPermission } from "@/features/anime/services/backgroundImportPermissions";

type Feedback = {
  title: string;
  message: string;
  success: boolean;
};

type SettingsItemProps = {
  title: string;
  description: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
};

type ImportProgress = {
  current: number;
  total: number;
  stage: "processing";
};

function SettingsItem({
  title,
  description,
  icon,
  onPress,
  disabled = false,
}: SettingsItemProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`flex-row items-center gap-4 rounded-2xl border border-border bg-surface p-4 ${
        disabled ? "opacity-50" : "active:opacity-70"
      }`}
    >
      <View className="h-12 w-12 items-center justify-center rounded-xl bg-primary/15">
        <AppIcon name={icon} size={22} color={colors.primaryLight} />
      </View>

      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-text">{title}</Text>
        <Text className="text-sm text-text-secondary">{description}</Text>
      </View>

      <AppIcon name="chevronRight" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const [isWorking, setIsWorking] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(
    null,
  );

  const queryClient = useQueryClient();

  async function handleExport() {
    if (isWorking) return;

    try {
      setIsWorking(true);

      const exported = await exportDatabaseToCsv();

      if (!exported) return;

      setFeedback({
        title: "Export erfolgreich",
        message: "Dein Datenbankexport wurde erstellt und gespeichert.",
        success: true,
      });
    } catch (error) {
      setFeedback({
        title: "Export fehlgeschlagen",
        message:
          error instanceof Error
            ? error.message
            : "Beim Export ist ein unbekannter Fehler aufgetreten.",
        success: false,
      });
    } finally {
      setIsWorking(false);
    }
  }

  async function handleImport() {
    if (isWorking) return;

    try {
      const permissionGranted = await requestBackgroundImportNotificationPermission();
      if (!permissionGranted) {
        setFeedback({
          title: "Benachrichtigungen nicht erlaubt",
          message: "Der Hintergrund-Import wurde nicht gestartet. Erlaube MediTrack Benachrichtigungen, damit du den Fortschritt der Franchise-Verarbeitung sehen kannst.",
          success: false,
        });
        return;
      }

      setIsWorking(true);
      setImportProgress(null);

      const result = await importDatabaseFromCsv();

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["library-media"] }),
        queryClient.invalidateQueries({ queryKey: ["anime-media-parts"] }),
        queryClient.invalidateQueries({ queryKey: ["library-franchises"] }),
      ]);

      if (result.franchisesQueued > 0) {
        setImportProgress({
          current: 0,
          total: result.franchisesQueued,
          stage: "processing",
        });

        // Die CSV-Daten sind bereits gespeichert und die Liste ist verfügbar.
        // Die Franchise-Aufträge laufen unabhängig von diesem Settings-Screen weiter.
        void processFranchiseImportQueue({
          batchId: result.franchiseBatchId,
          onProgress: (progress) => {
            setImportProgress({
              current: progress.completed + progress.failed,
              total: progress.total,
              stage: "processing",
            });
          },
        })
          .then(async (progress) => {
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ["library-media"] }),
              queryClient.invalidateQueries({ queryKey: ["anime-media-parts"] }),
              queryClient.invalidateQueries({ queryKey: ["library-franchises"] }),
            ]);

            setImportProgress(null);
            if (progress.failed > 0) {
              setFeedback({
                title: "Franchise-Verarbeitung abgeschlossen",
                message: `${progress.completed} erfolgreich verarbeitet. ${progress.failed} fehlgeschlagen.`,
                success: false,
              });
            }
          })
          .catch((error: unknown) => {
            setImportProgress(null);
            setFeedback({
              title: "Franchise-Verarbeitung unterbrochen",
              message:
                error instanceof Error
                  ? error.message
                  : "Die Franchise-Verarbeitung konnte nicht fortgesetzt werden. Offene Aufträge bleiben gespeichert.",
              success: false,
            });
          });
      }

      if (
        result.media === 0 &&
        result.mediaParts === 0 &&
        result.franchisesQueued === 0
      ) {
        setFeedback({
          title: "Keine neuen Einträge",
          message:
            "Es wurden keine neuen Medien, Medienteile oder Franchise-Aufträge importiert. Möglicherweise sind alle Einträge bereits vorhanden.",
          success: true,
        });

        return;
      }

      const messages = [
        `${result.media} Medien importiert.`,
        `${result.mediaParts} Medienteile importiert.`,
      ];

      if (result.franchisesQueued > 0) {
        messages.push(
          "",
          `${result.franchisesQueued} Franchise-Aufträge werden jetzt im Hintergrund verarbeitet.`,
          "Deine persönliche Anime-Liste ist bereits verfügbar und MediTrack kann weiter verwendet werden.",
        );
      }

      messages.push(
        "",
        "Bereits vorhandene Einträge wurden übersprungen.",
      );

      setFeedback({
        title: "CSV-Import abgeschlossen",
        message: messages.join("\n"),
        success: true,
      });
    } catch (error) {
      setFeedback({
        title: "Import fehlgeschlagen",
        message:
          error instanceof Error
            ? error.message
            : "Beim Import ist ein unbekannter Fehler aufgetreten.",
        success: false,
      });
    } finally {
      setIsWorking(false);
      setImportProgress(null);
    }
  }

  return (
    <ScreenContainer>
      <View className="gap-7">
        <SectionHeader
          eyebrow="VERWALTUNG"
          title="Einstellungen"
          subtitle="Verwalte deine Daten und die App."
        />

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Datenverwaltung</Text>

          <SettingsItem
            title="Daten exportieren"
            description="Speichere deine Bibliothek als CSV-Datei."
            icon="download"
            onPress={handleExport}
            disabled={isWorking}
          />

          <SettingsItem
            title="Daten importieren"
            description="Importiere deine Bibliothek aus einer CSV-Datei."
            icon="upload"
            onPress={handleImport}
            disabled={isWorking}
          />
        </View>

        <View className="h-px bg-border" />

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Entwicklung</Text>

          <SettingsItem
            title="Datenbank"
            description="Zeige Tabellen und verwalte lokale Datenbankeinträge."
            icon="database"
            onPress={() => router.push("/dev-database")}
            disabled={isWorking}
          />
        </View>

        {(isWorking || importProgress !== null) && (
          <View className="gap-3 rounded-xl border border-border bg-surface p-4">
            <View className="flex-row items-center justify-center gap-3">
              <ActivityIndicator size="small" color={colors.primary} />

              <Text className="text-sm text-text-secondary">
                {importProgress
                  ? "Deine Anime-Liste ist verfügbar. Franchise-Daten werden im Hintergrund geladen."
                  : "CSV-Datei wird importiert ..."}
              </Text>
            </View>

            {importProgress && importProgress.total > 0 && (
              <>
                <View className="h-2 overflow-hidden rounded-full bg-border">
                  <View
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.min(
                        100,
                        (importProgress.current / importProgress.total) * 100,
                      )}%`,
                    }}
                  />
                </View>

                <Text className="text-center text-xs text-text-secondary">
                  {importProgress.current} von {importProgress.total}
                </Text>
              </>
            )}
          </View>
        )}
      </View>

      <Modal
        visible={feedback !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setFeedback(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-6">
          <View className="w-full max-w-md rounded-3xl border border-border bg-surface p-6">
            <View className="mb-5 items-center">
              <View
                className="h-16 w-16 items-center justify-center rounded-full"
                style={{
                  backgroundColor: feedback?.success
                    ? `${colors.success}20`
                    : `${colors.error}20`,
                }}
              >
                <AppIcon
                  name={feedback?.success ? "check" : "close"}
                  size={30}
                  color={feedback?.success ? colors.success : colors.error}
                />
              </View>
            </View>

            <Text className="text-center text-xl font-bold text-text">
              {feedback?.title}
            </Text>

            <Text className="mt-3 text-center text-sm leading-6 text-text-secondary">
              {feedback?.message}
            </Text>

            <Pressable
              onPress={() => setFeedback(null)}
              className="mt-6 items-center rounded-xl bg-primary px-5 py-3 active:opacity-80"
            >
              <Text className="font-semibold text-white">Schließen</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
