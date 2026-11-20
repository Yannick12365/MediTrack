import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import MediaProgressModal from "@/components/media/MediaProgressModal";
import type { MediaStatus } from "@/components/media/MediaStatusSelector";
import AppIcon from "@/components/ui/AppIcon";
import { useToast } from "@/components/ui/toast/ToastProvider";

import AnimeDescription from "@/features/anime/components/detail/AnimeDescription";
import AnimeInfo from "@/features/anime/components/detail/AnimeInfo";

import {
  useAnimeMediaParts,
  useDeleteAnimeMediaPart,
  useSavedAnime,
  useUpdateAnimeMediaPart,
} from "@/features/anime/hooks/useAnimeMediaParts";
import { useSaveAnimePart } from "@/features/anime/hooks/useSaveAnimePart";

import type { MediaPartRecord } from "@/database/types";

import { colors } from "@/theme";

import type { GroupedAnimeContent } from "../../utils/animeGrouping";

interface AnimeContentSectionProps {
  title: string;
  entries: GroupedAnimeContent[];
  anime: {
    id: number;
    title: string;
    coverImage: string;
  };
}

interface AnimeContentItemProps {
  entry: GroupedAnimeContent;
  anime: AnimeContentSectionProps["anime"];
  savedPart?: MediaPartRecord;
}

const STATUS_LABELS: Record<MediaStatus, string> = {
  planned: "Geplant",
  watching: "Schaue ich",
  completed: "Abgeschlossen",
};

function AnimeContentItem({ entry, anime, savedPart }: AnimeContentItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const { showToast } = useToast();

  const saveAnimePart = useSaveAnimePart();
  const updateAnimePart = useUpdateAnimeMediaPart();
  const deleteAnimePart = useDeleteAnimeMediaPart();

  const isSeason = entry.category === "season";

  const savedStatus = savedPart?.status ?? null;
  const savedProgress = savedPart?.progress ?? 0;

  async function handleConfirm(status: MediaStatus, progress: number) {
    const isNewEntry = !savedPart;

    const finalProgress =
      status === "planned"
        ? 0
        : status === "completed"
          ? (entry.episodes ?? progress)
          : progress;

    try {
      if (savedPart) {
        await updateAnimePart.mutateAsync({
          id: savedPart.id,
          status,
          progress: finalProgress,
        });
      } else {
        const result = await saveAnimePart.mutateAsync({
          anime,
          part: {
            externalId: entry.id,
            source: "anilist",
            title: entry.title,
            format: entry.format,
            partType: entry.category,
            seasonYear: entry.seasonYear,
            coverImage: entry.coverImage.large,
            totalEpisodes: entry.episodes,
          },
        });

        await updateAnimePart.mutateAsync({
          id: result.part.id,
          status,
          progress: finalProgress,
        });
      }

      setIsModalVisible(false);
      setIsExpanded(false);

      showToast(
        isNewEntry ? "Zur Liste hinzugefügt" : "Änderungen gespeichert",
        "success",
      );
    } catch (error) {
      console.error("Anime-Eintrag konnte nicht gespeichert werden:", error);
      showToast("Speichern fehlgeschlagen", "error");
    }
  }

  async function handleDelete() {
    if (!savedPart) {
      return;
    }

    try {
      await deleteAnimePart.mutateAsync(savedPart.id);

      setIsModalVisible(false);
      setIsExpanded(false);

      showToast("Aus Liste entfernt", "success");
    } catch (error) {
      console.error("Anime-Eintrag konnte nicht entfernt werden:", error);
      showToast("Entfernen fehlgeschlagen", "error");
    }
  }

  return (
    <View className="gap-2">
      <View className="overflow-hidden rounded-xl border border-border bg-surface">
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
            <AppIcon
              name="chevronDown"
              size={20}
              color={colors.textSecondary}
            />
          </View>
        </Pressable>

        {isExpanded && (
          <View className="gap-4 border-t border-border p-4">
            <AnimeInfo anime={entry} />

            {entry.description && (
              <AnimeDescription description={entry.description} />
            )}

            {isSeason && (
              <View className="gap-1">
                <Text className="text-sm text-text-secondary">Episoden</Text>

                <Text className="font-semibold text-text">
                  {entry.episodes !== null
                    ? `${entry.episodes} Episoden`
                    : "Episodenanzahl unbekannt"}
                </Text>
              </View>
            )}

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

        <MediaProgressModal
          visible={isModalVisible}
          title={entry.title}
          totalEpisodes={entry.episodes}
          showProgress={isSeason}
          initialStatus={savedStatus ?? "planned"}
          initialProgress={savedProgress}
          onClose={() => setIsModalVisible(false)}
          onConfirm={handleConfirm}
          onDelete={savedPart ? handleDelete : undefined}
        />
      </View>
    </View>
  );
}

export default function AnimeContentSection({
  title,
  entries,
  anime,
}: AnimeContentSectionProps) {
  const { data: savedAnime } = useSavedAnime(anime.id);

  const { data: savedParts } = useAnimeMediaParts(savedAnime?.id ?? null);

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
        {entries.map((entry) => {
          const savedPart = savedParts?.find(
            (part) => part.external_id === entry.id,
          );

          return (
            <AnimeContentItem
              key={entry.id}
              entry={entry}
              anime={anime}
              savedPart={savedPart}
            />
          );
        })}
      </View>
    </View>
  );
}
