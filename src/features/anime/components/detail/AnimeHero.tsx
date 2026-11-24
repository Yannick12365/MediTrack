import { Image, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import type { AniListAnimeDetail } from "@/features/anime/types/anilist";
import { colors } from "@/theme";

interface AnimeHeroProps {
  anime: AniListAnimeDetail;
}

export default function AnimeHero({ anime }: AnimeHeroProps) {
  const title =
    anime.title.english ??
    anime.title.romaji ??
    anime.title.native ??
    "Unbekannter Titel";

  return (
    <View className="gap-4">
      {/* Banner */}
      {anime.bannerImage && (
        <Image
          source={{ uri: anime.bannerImage }}
          className="h-48 w-full rounded-2xl"
          resizeMode="cover"
        />
      )}

      {/* Cover und Informationen */}
      <View className="flex-row gap-4">
        <Image
          source={{ uri: anime.coverImage.large }}
          className="h-56 w-40 rounded-xl"
          resizeMode="cover"
        />

        <View className="flex-1 justify-center gap-2">
          <Text className="text-xl font-bold text-text">{title}</Text>

          {anime.title.native && (
            <Text className="text-sm text-text-secondary">
              {anime.title.native}
            </Text>
          )}

          <Text className="text-sm text-text-secondary">
            {anime.seasonYear ?? "Jahr unbekannt"}
            {" · "}
            {anime.format ?? "Format unbekannt"}
          </Text>

          {anime.averageScore !== null && (
            <View className="flex-row items-center gap-2">
              <AppIcon name="star" size={18} color={colors.primaryLight} />

              <Text className="font-semibold text-text">
                {anime.averageScore / 10}/10
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
