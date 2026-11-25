import ScreenContainer from "@/components/layout/ScreenContainer";
import SectionHeader from "@/components/layout/SectionHeader";
import AppIcon from "@/components/ui/AppIcon";
import { getDatabase } from "@/database/database";
import Pagination from "@/features/anime/components/Pagination";
import { colors } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";

type TableName = "media" | "media_parts";
type DatabaseRow = Record<string, unknown>;

type PendingDelete = {
  row: DatabaseRow;
  table: TableName;
} | null;

const ITEMS_PER_PAGE = 10;

const TABLES: { name: TableName; label: string }[] = [
  { name: "media", label: "Medien" },
  { name: "media_parts", label: "Medien-Teile" },
];

export default function DatabaseScreen() {
  const queryClient = useQueryClient();

  const [selectedTable, setSelectedTable] = useState<TableName>("media");
  const [rows, setRows] = useState<DatabaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const database = await getDatabase();
      const result = await database.getAllAsync<DatabaseRow>(
        `SELECT * FROM "${selectedTable}" ORDER BY id DESC`,
      );

      setRows(result);
    } catch (err) {
      console.error("Datenbank konnte nicht gelesen werden:", err);
      setError("Die Datenbankdaten konnten nicht geladen werden.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [selectedTable]);

  useEffect(() => {
    setExpandedId(null);
    setCurrentPage(1);
    loadData();
  }, [loadData]);

  // Pagination berechnen
  const totalPages = Math.max(1, Math.ceil(rows.length / ITEMS_PER_PAGE));

  // Aktuelle Seite korrigieren, falls Einträge gelöscht wurden.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const visibleRows = rows.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const deleteEntry = (row: DatabaseRow) => {
    if (typeof row.id !== "number") {
      setError("Die ID des Eintrags ist ungültig.");
      return;
    }

    setPendingDelete({
      row,
      table: selectedTable,
    });
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;

    const { row, table } = pendingDelete;
    const id = row.id;

    if (typeof id !== "number") return;

    try {
      setDeleting(true);

      const database = await getDatabase();

      await database.runAsync(`DELETE FROM "${table}" WHERE id = ?`, [id]);

      setPendingDelete(null);
      setExpandedId(null);

      if (table === selectedTable) {
        await loadData();
      }
    } catch (err) {
      console.error("Eintrag konnte nicht gelöscht werden:", err);
      setError("Der Eintrag konnte nicht gelöscht werden.");
    } finally {
      setDeleting(false);
    }
  };

  const resetDatabase = async () => {
    if (resetting) return;

    try {
      setResetting(true);
      const database = await getDatabase();

      await database.withTransactionAsync(async () => {
        // Erst abhängige Tabellen leeren, danach die übergeordneten Tabellen.
        await database.execAsync(`
          DELETE FROM franchise_entries;
          DELETE FROM franchises;
          DELETE FROM anime;
          DELETE FROM media_parts;
          DELETE FROM media;
          DELETE FROM sqlite_sequence
          WHERE name IN ('media', 'media_parts', 'franchises');
        `);
      });

      // Alle gecachten Listen- und Detaildaten verwerfen.
      queryClient.clear();

      setResetConfirmVisible(false);
      setExpandedId(null);
      setCurrentPage(1);
      setError(null);

      await loadData();
    } catch (err) {
      console.error("Datenbank konnte nicht vollständig geleert werden:", err);
      setError("Die Datenbank konnte nicht vollständig geleert werden.");
    } finally {
      setResetting(false);
    }
  };

  const pendingTitle = pendingDelete
    ? String(pendingDelete.row.title ?? `Eintrag #${pendingDelete.row.id}`)
    : "";

  return (
    <ScreenContainer safeAreaBottom>
      <View className="gap-8">
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/settings");
            }
          }}
          className="flex-row items-center gap-2 self-start"
        >
          <AppIcon name="chevronLeft" color={colors.primary} />
          <Text className="font-semibold text-primary">Zurück</Text>
        </Pressable>

        <SectionHeader
          eyebrow="ENTWICKLUNG"
          title="Datenbank"
          subtitle="Direkter Einblick in die lokal gespeicherten Daten."
        />

        <View className="gap-5">
          <View className="flex-row gap-3">
            {TABLES.map((table) => {
              const active = selectedTable === table.name;

              return (
                <Pressable
                  key={table.name}
                  onPress={() => {
                    setSelectedTable(table.name);
                    setCurrentPage(1);
                    setExpandedId(null);
                  }}
                  className={`flex-1 items-center rounded-xl border p-3 ${
                    active
                      ? "border-primary bg-primary/15"
                      : "border-border bg-surface"
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      active ? "text-primary-light" : "text-text-secondary"
                    }`}
                  >
                    {table.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-text-secondary">
              {rows.length} Einträge
            </Text>

            <Pressable
              onPress={loadData}
              className="rounded-lg bg-surface-secondary px-4 py-2"
            >
              <Text className="font-semibold text-text">Aktualisieren</Text>
            </Pressable>
          </View>

          <View className="gap-2 rounded-2xl border border-error/50 bg-error/5 p-4">
            <View className="flex-row items-center gap-2">
              <AppIcon name="info" size={18} color={colors.error} />
              <Text className="font-semibold text-error">Gefahrenbereich</Text>
            </View>

            <Text className="text-sm leading-5 text-text-secondary">
              Löscht sämtliche Medien, Medienteile, Anime-Daten und
              gespeicherten Franchise-Verknüpfungen dauerhaft von diesem Gerät.
            </Text>

            <Pressable
              onPress={() => setResetConfirmVisible(true)}
              disabled={resetting || deleting}
              style={{ backgroundColor: colors.error }}
              className="mt-1 flex-row items-center justify-center gap-2 rounded-xl p-3"
            >
              <AppIcon name="close" size={18} color="#FFFFFF" />
              <Text className="font-semibold text-white">
                Gesamten Datenbankinhalt löschen
              </Text>
            </Pressable>
          </View>

          {loading ? (
            <View className="items-center py-12">
              <ActivityIndicator size="large" color={colors.primary} />
              <Text className="mt-3 text-text-secondary">
                Daten werden geladen ...
              </Text>
            </View>
          ) : error ? (
            <View className="rounded-xl border border-error bg-surface p-4">
              <Text className="text-error">{error}</Text>
            </View>
          ) : rows.length === 0 ? (
            <View className="rounded-xl border border-border bg-surface p-6">
              <Text className="text-center font-semibold text-text">
                Keine Einträge vorhanden
              </Text>
              <Text className="mt-2 text-center text-sm text-text-secondary">
                Diese Tabelle ist aktuell leer.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {visibleRows.map((row, index) => {
                const id = Number(row.id ?? startIndex + index);
                const expanded = expandedId === id;
                const title = String(row.title ?? `Eintrag #${id}`);

                return (
                  <View
                    key={String(row.id ?? startIndex + index)}
                    className="overflow-hidden rounded-xl border border-border bg-surface"
                  >
                    <Pressable
                      onPress={() => setExpandedId(expanded ? null : id)}
                      className="flex-row items-center justify-between p-4"
                    >
                      <View className="flex-1">
                        <Text className="font-bold text-text">{title}</Text>
                        <Text className="mt-1 text-xs text-text-secondary">
                          Eintrag #{String(row.id ?? startIndex + index + 1)}
                        </Text>
                      </View>

                      <Text className="ml-3 text-lg text-primary-light">
                        {expanded ? "−" : "+"}
                      </Text>
                    </Pressable>

                    {expanded && (
                      <View className="border-t border-border px-4 pb-4">
                        {Object.entries(row).map(([key, value]) => (
                          <View
                            key={key}
                            className="flex-row justify-between gap-4 border-b border-border py-3"
                          >
                            <Text className="flex-1 text-sm text-text-secondary">
                              {key}
                            </Text>
                            <Text className="flex-1 text-right text-sm text-text">
                              {value === null ? "NULL" : String(value)}
                            </Text>
                          </View>
                        ))}

                        <Pressable
                          onPress={() => deleteEntry(row)}
                          style={{
                            backgroundColor: "rgba(239, 68, 68, 0.18)",
                            borderColor: colors.error,
                            borderWidth: 1,
                          }}
                          className="mt-4 flex-row items-center justify-center gap-2 rounded-xl p-3"
                        >
                          <AppIcon
                            name="close"
                            size={18}
                            color={colors.error}
                          />
                          <Text
                            style={{ color: colors.error }}
                            className="font-semibold"
                          >
                            Eintrag löschen
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}

              <Pagination
                currentPage={currentPage}
                hasNextPage={currentPage < totalPages}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  setExpandedId(null);
                }}
                disabled={loading || deleting}
              />
            </View>
          )}
        </View>
      </View>

      <Modal
        visible={pendingDelete !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full max-w-md rounded-2xl border border-border bg-surface p-6">
            <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-error/15">
              <AppIcon name="close" size={24} color={colors.error} />
            </View>

            <Text className="text-xl font-bold text-text">
              Eintrag löschen?
            </Text>

            <Text className="mt-3 leading-6 text-text-secondary">
              Möchtest du{" "}
              <Text className="font-semibold text-text">{pendingTitle}</Text>{" "}
              wirklich löschen?
              {pendingDelete?.table === "media" &&
                " Zugehörige Medien-Teile werden ebenfalls gelöscht."}
            </Text>

            <View className="mt-6 flex-row gap-3">
              <Pressable
                disabled={deleting}
                onPress={() => setPendingDelete(null)}
                className="flex-1 items-center rounded-xl border border-border bg-surface-secondary px-4 py-3"
              >
                <Text className="font-semibold text-text">Abbrechen</Text>
              </Pressable>

              <Pressable
                disabled={deleting}
                onPress={confirmDelete}
                style={{ backgroundColor: colors.error }}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl px-4 py-3"
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-semibold text-white">Löschen</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={resetConfirmVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!resetting) setResetConfirmVisible(false);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-6">
          <View className="w-full max-w-md rounded-2xl border border-border bg-surface p-6">
            <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-error/15">
              <AppIcon name="info" size={24} color={colors.error} />
            </View>

            <Text className="text-xl font-bold text-text">
              Gesamte Datenbank löschen?
            </Text>

            <Text className="mt-3 leading-6 text-text-secondary">
              Diese Aktion entfernt alle Medien, Fortschritte, Anime-Metadaten
              und Franchise-Daten dauerhaft. Die Tabellenstruktur bleibt
              erhalten. Dieser Vorgang kann nicht rückgängig gemacht werden.
            </Text>

            <View className="mt-6 flex-row gap-3">
              <Pressable
                disabled={resetting}
                onPress={() => setResetConfirmVisible(false)}
                className="flex-1 items-center rounded-xl border border-border bg-surface-secondary px-4 py-3"
              >
                <Text className="font-semibold text-text">Abbrechen</Text>
              </Pressable>

              <Pressable
                disabled={resetting}
                onPress={resetDatabase}
                style={{ backgroundColor: colors.error }}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl px-4 py-3"
              >
                {resetting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-semibold text-white">
                    Endgültig löschen
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
