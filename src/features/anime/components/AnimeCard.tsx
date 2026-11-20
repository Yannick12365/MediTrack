import { Image, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";
import type { AniListMedia } from "../types/anilist";

interface AnimeCardProps {
  anime: AniListMedia;
}

export default function AnimeCard({ anime }: AnimeCardProps) {
  const title =
    anime.title.english ??
    anime.title.romaji ??
    anime.title.native ??
    "Unbekannter Titel";

  return (
    <View className="flex-row overflow-hidden rounded-xl border border-border bg-surface">
      <Image
        source={{ uri: anime.coverImage.large }}
        className="h-40 w-28"
        resizeMode="cover"
      />

      <View className="flex-1 justify-center p-4">
        <Text className="text-base font-bold text-text" numberOfLines={2}>
          {title}
        </Text>

        <Text className="mt-2 text-sm text-text-secondary">
          {anime.seasonYear ?? "Unbekanntes Jahr"}
          {" · "}
          {anime.format ?? "Unbekanntes Format"}
        </Text>

        <Text className="mt-1 text-sm text-text-secondary">
          {anime.episodes ? `${anime.episodes} Episoden` : "Episoden unbekannt"}
        </Text>

        {anime.averageScore !== null && (
          <View className="mt-3 flex-row items-center gap-1">
            <AppIcon name="star" size={14} color={colors.primaryLight} />

            <Text className="text-sm font-semibold text-text">
              {anime.averageScore / 10}/10
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
