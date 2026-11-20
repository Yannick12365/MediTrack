import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

import type { GroupedAnimeContent } from "../../utils/animeGrouping";

interface AnimeContentSectionProps {
  title: string;
  entries: GroupedAnimeContent[];
}

export default function AnimeContentSection({
  title,
  entries,
}: AnimeContentSectionProps) {
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  if (entries.length === 0) {
    return null;
  }

  function toggleEntry(id: number) {
    setExpandedIds((current) =>
      current.includes(id)
        ? current.filter((entryId) => entryId !== id)
        : [...current, id],
    );
  }

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-bold text-text">{title}</Text>

        <Text className="text-sm text-text-secondary">{entries.length}</Text>
      </View>

      <View className="gap-2">
        {entries.map((entry) => {
          const isExpanded = expandedIds.includes(entry.id);

          return (
            <View
              key={entry.id}
              className="overflow-hidden rounded-xl border border-border bg-surface"
            >
              <Pressable
                onPress={() => toggleEntry(entry.id)}
                className="flex-row items-center justify-between p-4"
              >
                <View className="flex-1 gap-1 pr-3">
                  <Text className="font-semibold text-text">{entry.title}</Text>

                  <Text className="text-sm text-text-secondary">
                    {entry.seasonYear ?? "Jahr unbekannt"}
                    {" · "}
                    {entry.format ?? "Format unbekannt"}
                  </Text>
                </View>

                <AppIcon
                  name="chevronRight"
                  size={20}
                  color={colors.textSecondary}
                  strokeWidth={2}
                />

                <View
                  pointerEvents="none"
                  className="absolute right-4"
                  style={{
                    transform: [{ rotate: isExpanded ? "90deg" : "0deg" }],
                  }}
                >
                  <AppIcon
                    name="chevronRight"
                    size={20}
                    color={colors.textSecondary}
                  />
                </View>
              </Pressable>

              {isExpanded && (
                <View className="gap-2 border-t border-border px-4 py-3">
                  <Text className="text-sm text-text-secondary">Episoden</Text>

                  <Text className="font-semibold text-text">
                    {entry.episodes !== null
                      ? `${entry.episodes} Episoden`
                      : "Episodenanzahl unbekannt"}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
