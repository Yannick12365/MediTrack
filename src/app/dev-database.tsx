import ScreenContainer from "@/components/layout/ScreenContainer";
import SectionHeader from "@/components/layout/SectionHeader";
import { getDatabase } from "@/database/database";
import { colors } from "@/theme";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";

type TableName = "media" | "media_parts";
type DatabaseRow = Record<string, unknown>;

const TABLES: { name: TableName; label: string }[] = [
  { name: "media", label: "Medien" },
  { name: "media_parts", label: "Medien-Teile" },
];

export default function DatabaseScreen() {
  const [selectedTable, setSelectedTable] = useState<TableName>("media");
  const [rows, setRows] = useState<DatabaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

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
    loadData();
  }, [loadData]);

  const deleteEntry = (row: DatabaseRow) => {
    const id = row.id;

    if (typeof id !== "number") {
      Alert.alert("Fehler", "Die ID des Eintrags ist ungültig.");
      return;
    }

    const title = String(row.title ?? `Eintrag #${id}`);

    Alert.alert(
      "Eintrag löschen?",
      selectedTable === "media"
        ? `Möchtest du "${title}" wirklich löschen? Zugehörige Medien-Teile werden ebenfalls gelöscht.`
        : `Möchtest du "${title}" wirklich löschen?`,
      [
        {
          text: "Abbrechen",
          style: "cancel",
        },
        {
          text: "Löschen",
          style: "destructive",
          onPress: async () => {
            try {
              const database = await getDatabase();

              await database.runAsync(
                `DELETE FROM "${selectedTable}" WHERE id = ?`,
                [id],
              );

              setExpandedId(null);
              await loadData();
            } catch (err) {
              console.error("Eintrag konnte nicht gelöscht werden:", err);
              Alert.alert(
                "Fehler",
                "Der Eintrag konnte nicht gelöscht werden.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <ScreenContainer>
      <SectionHeader
        eyebrow="ENTWICKLUNG"
        title="Datenbank"
        subtitle="Direkter Einblick in die lokal gespeicherten Daten."
      />

      <View className="mb-5 flex-row gap-3">
        {TABLES.map((table) => {
          const active = selectedTable === table.name;

          return (
            <Pressable
              key={table.name}
              onPress={() => setSelectedTable(table.name)}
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

      <View className="mb-4 flex-row items-center justify-between">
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
          {rows.map((row, index) => {
            const id = Number(row.id ?? index);
            const expanded = expandedId === id;
            const title = String(row.title ?? `Eintrag #${id}`);

            return (
              <View
                key={String(row.id ?? index)}
                className="overflow-hidden rounded-xl border border-border bg-surface"
              >
                <Pressable
                  onPress={() => setExpandedId(expanded ? null : id)}
                  className="flex-row items-center justify-between p-4"
                >
                  <View className="flex-1">
                    <Text className="font-bold text-text">{title}</Text>
                    <Text className="mt-1 text-xs text-text-secondary">
                      Eintrag #{String(row.id ?? index + 1)}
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
                      className="mt-4 items-center rounded-lg border border-error/50 bg-error/10 px-4 py-3"
                    >
                      <Text className="font-semibold text-error">
                        Eintrag löschen
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}
