import { router } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import type { MediaPartRecord } from "@/database/types";
import { colors } from "@/theme";
import { MEDIA_STATUS_LABELS, type MediaCategory } from "@/types/media";

interface LibraryMediaCardProps {
  media: MediaPartRecord;
  category: MediaCategory;
}

export default function LibraryMediaCard({
  media,
  category,
}: LibraryMediaCardProps) {
  const hasEpisodeCount =
    media.total_episodes !== null && media.total_episodes > 0;

  const progressPercentage = hasEpisodeCount
    ? Math.min((media.progress / media.total_episodes!) * 100, 100)
    : 0;

  const canOpenDetail = media.source === "anilist";

  return (
    <Pressable
      disabled={!canOpenDetail}
      onPress={() => router.push(`/anime/${media.external_id}?mode=single`)}
      className="flex-row gap-4 rounded-2xl border border-border bg-surface p-3 active:opacity-75"
    >
      {media.cover_image ? (
        <Image
          source={{ uri: media.cover_image }}
          className="h-32 w-24 rounded-xl bg-surface-secondary"
          resizeMode="cover"
        />
      ) : (
        <View className="h-32 w-24 items-center justify-center rounded-xl bg-surface-secondary">
          <AppIcon name="bookmark" size={28} color={colors.textMuted} />
        </View>
      )}

      <View className="flex-1 justify-center gap-2">
        <Text className="text-base font-bold text-text" numberOfLines={2}>
          {media.title}
        </Text>

        <Text className="text-xs text-text-secondary">
          {category}
          {media.part_type === "season"
            ? " · Staffel"
            : media.part_type === "movie"
              ? " · Film"
              : media.part_type === "special"
                ? " · Special"
                : ""}
          {media.season_year ? ` · ${media.season_year}` : ""}
        </Text>

        <View className="self-start rounded-lg bg-surface-secondary px-2.5 py-1">
          <Text className="text-xs font-semibold text-primary-light">
            {MEDIA_STATUS_LABELS[media.status]}
          </Text>
        </View>

        {hasEpisodeCount && (
          <View className="mt-1 gap-1.5">
            <View className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
              <View
                className="h-full rounded-full bg-primary"
                style={{ width: `${progressPercentage}%` }}
              />
            </View>

            <Text className="text-xs text-text-muted">
              {media.progress} / {media.total_episodes} Folgen
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}
