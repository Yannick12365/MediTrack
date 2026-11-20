import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import MediaProgressModal from "@/components/media/MediaProgressModal";
import type { MediaStatus } from "@/components/media/MediaStatusSelector";
import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

import type { GroupedAnimeContent } from "../../utils/animeGrouping";

interface AnimeContentSectionProps {
  title: string;
  entries: GroupedAnimeContent[];
}

interface AnimeContentItemProps {
  entry: GroupedAnimeContent;
}

const STATUS_LABELS: Record<MediaStatus, string> = {
  planned: "Geplant",
  watching: "Schaue ich",
  completed: "Abgeschlossen",
};

function AnimeContentItem({ entry }: AnimeContentItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Vorläufiger lokaler Zustand
  const [savedStatus, setSavedStatus] = useState<MediaStatus | null>(null);
  const [savedProgress, setSavedProgress] = useState(0);

  const isSeason = entry.category === "season";

  function handleConfirm(status: MediaStatus, progress: number) {
    setSavedStatus(status);

    if (status === "planned") {
      setSavedProgress(0);
    } else if (status === "completed") {
      setSavedProgress(entry.episodes ?? progress);
    } else {
      setSavedProgress(progress);
    }
  }

  return (
    <View className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* Staffel / Inhalt */}
      <Pressable
        onPress={() => setIsExpanded((current) => !current)}
        className="flex-row items-center justify-between p-4"
      >
        <View className="flex-1 gap-1 pr-3">
          <Text className="font-semibold text-text">{entry.title}</Text>

          <Text className="text-sm text-text-secondary">
            {entry.seasonYear ?? "Jahr unbekannt"}
            {" · "}
            {entry.format ?? "Format unbekannt"}
          </Text>

          {savedStatus !== null && (
            <Text className="text-sm text-primary">
              {STATUS_LABELS[savedStatus]}
              {savedStatus === "watching" && isSeason
                ? ` · ${savedProgress}/${entry.episodes ?? "?"} Folgen`
                : ""}
            </Text>
          )}
        </View>

        <View
          style={{
            transform: [{ rotate: isExpanded ? "180deg" : "0deg" }],
          }}
        >
          <AppIcon name="chevronDown" size={20} color={colors.textSecondary} />
        </View>
      </Pressable>

      {/* Aufgeklappter Bereich */}
      {isExpanded && (
        <View className="gap-4 border-t border-border p-4">
          <View className="gap-1">
            <Text className="text-sm text-text-secondary">Episoden</Text>

            <Text className="font-semibold text-text">
              {entry.episodes !== null
                ? `${entry.episodes} Episoden`
                : "Episodenanzahl unbekannt"}
            </Text>
          </View>

          <Pressable
            onPress={() => setIsModalVisible(true)}
            className="flex-row items-center justify-center gap-2 rounded-lg bg-primary p-3"
          >
            <AppIcon
              name={savedStatus === null ? "plus" : "check"}
              size={18}
              color={colors.white}
            />

            <Text className="font-semibold text-white">
              {savedStatus === null
                ? "Zur Liste hinzufügen"
                : "Status bearbeiten"}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Wiederverwendbares Status-Popup */}
      <MediaProgressModal
        visible={isModalVisible}
        title={entry.title}
        totalEpisodes={entry.episodes}
        showProgress={isSeason}
        initialStatus={savedStatus ?? "planned"}
        initialProgress={savedProgress}
        onClose={() => setIsModalVisible(false)}
        onConfirm={handleConfirm}
      />
    </View>
  );
}

export default function AnimeContentSection({
  title,
  entries,
}: AnimeContentSectionProps) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-lg font-bold text-text">{title}</Text>

        <Text className="text-sm text-text-secondary">{entries.length}</Text>
      </View>

      <View className="gap-2">
        {entries.map((entry) => (
          <AnimeContentItem key={entry.id} entry={entry} />
        ))}
      </View>
    </View>
  );
}
