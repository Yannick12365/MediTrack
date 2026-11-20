import { colors } from "@/theme";
import { Image, Pressable, Text, View } from "react-native";
import type { AniListMedia } from "../types/anilist";

interface AnimeCardProps {
  anime: AniListMedia;
  onPress: () => void;
}

export default function AnimeCard({ anime, onPress }: AnimeCardProps) {
  const title =
    anime.title.english ??
    anime.title.romaji ??
    anime.title.native ??
    "Unbekannter Titel";

  return (
    <Pressable
      onPress={onPress}
      className="flex-row overflow-hidden rounded-xl border border-border bg-surface"
    >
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
          {anime.seasonYear ?? "Unbekanntes Jahr"} ·{" "}
          {anime.format ?? "Unbekanntes Format"}
        </Text>

        <Text className="mt-1 text-sm text-text-secondary">
          {anime.episodes ? `${anime.episodes} Episoden` : "Episoden unbekannt"}
        </Text>

        {anime.averageScore !== null && (
          <View className="mt-3 flex-row items-center gap-1">
            <Text style={{ color: colors.primaryLight }}>★</Text>
            <Text className="text-sm font-semibold text-text">
              {anime.averageScore / 10}/10
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}
