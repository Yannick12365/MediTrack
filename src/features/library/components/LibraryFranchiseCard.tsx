import { Image, Pressable, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import type { MediaStatus } from "@/database/types";
import { colors } from "@/theme";
import { MEDIA_STATUS_LABELS } from "@/types/media";

interface LibraryFranchiseCardProps {
  title: string;
  coverImage: string | null;
  status: MediaStatus;
  seasonCount: number;
  movieCount: number;
  specialCount: number;
  onPress?: () => void;
}

export default function LibraryFranchiseCard({
  title,
  coverImage,
  status,
  seasonCount,
  movieCount,
  specialCount,
  onPress,
}: LibraryFranchiseCardProps) {
  const details = [
    seasonCount > 0 ? `${seasonCount} Staffeln` : null,
    movieCount > 0 ? `${movieCount} Filme` : null,
    specialCount > 0 ? `${specialCount} Specials` : null,
  ].filter(Boolean);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row gap-4 rounded-2xl border border-border bg-surface p-3 active:opacity-75"
    >
      {coverImage ? (
        <Image
          source={{ uri: coverImage }}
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
          {title}
        </Text>

        <Text className="text-xs text-text-secondary">Anime-Franchise</Text>

        <View className="self-start rounded-lg bg-surface-secondary px-2.5 py-1">
          <Text className="text-xs font-semibold text-primary-light">
            {MEDIA_STATUS_LABELS[status]}
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <View className="rounded-lg bg-surface-secondary px-2 py-1">
            <Text className="text-xs text-text-secondary">
              {seasonCount} Staffeln
            </Text>
          </View>

          <View className="rounded-lg bg-surface-secondary px-2 py-1">
            <Text className="text-xs text-text-secondary">
              {movieCount} Filme
            </Text>
          </View>

          <View className="rounded-lg bg-surface-secondary px-2 py-1">
            <Text className="text-xs text-text-secondary">
              {specialCount} Specials
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
