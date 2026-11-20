import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Image, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";
import { useAnimeDetail } from "@/features/anime/hooks/useAnimeDetail";
import { colors } from "@/theme";

export default function AnimeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const animeId = Number(id);

  const { data: anime, isLoading, isError } = useAnimeDetail(animeId);

  const title =
    anime?.title.english ??
    anime?.title.romaji ??
    anime?.title.native ??
    "Unbekannter Titel";

  if (isLoading) {
    return (
      <ScreenContainer>
        <View className="flex-1 items-center justify-center py-20">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-text-secondary">
            Anime-Details werden geladen ...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (isError || !anime) {
    return (
      <ScreenContainer>
        <Text className="text-xl font-bold text-text">
          Anime konnte nicht geladen werden.
        </Text>

        <Text className="mt-2 text-text-secondary">
          Bitte überprüfe deine Internetverbindung und versuche es erneut.
        </Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View className="gap-5">
        {/* Zurück-Button */}
        <Text
          onPress={() => router.back()}
          className="font-semibold"
          style={{ color: colors.primaryLight }}
        >
          ‹ Zurück zur Suche
        </Text>

        {/* Banner */}
        {anime.bannerImage && (
          <Image
            source={{ uri: anime.bannerImage }}
            className="h-44 w-full rounded-xl"
            resizeMode="cover"
          />
        )}

        {/* Titel und Cover */}
        <View className="flex-row gap-4">
          <Image
            source={{ uri: anime.coverImage.large }}
            className="h-52 w-36 rounded-xl"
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
              {anime.seasonYear ?? "Jahr unbekannt"} ·{" "}
              {anime.format ?? "Format unbekannt"}
            </Text>

            {anime.averageScore !== null && (
              <View className="flex-row items-center gap-2">
                <AppIcon name="star" size={17} color={colors.primaryLight} />
                <Text className="font-semibold text-text">
                  {anime.averageScore / 10}/10
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Anime-Informationen */}
        <View className="rounded-xl border border-border bg-surface p-4">
          <Text className="text-lg font-bold text-text">Informationen</Text>

          <Text className="mt-3 text-sm text-text-secondary">
            Episoden: {anime.episodes ?? "Unbekannt"}
          </Text>

          <Text className="mt-2 text-sm text-text-secondary">
            Status: {anime.status ?? "Unbekannt"}
          </Text>

          <Text className="mt-2 text-sm text-text-secondary">
            Studio:{" "}
            {anime.studios.nodes.map((studio) => studio.name).join(", ") ||
              "Unbekannt"}
          </Text>
        </View>

        {/* Genres */}
        {anime.genres.length > 0 && (
          <View>
            <Text className="mb-3 text-lg font-bold text-text">Genres</Text>

            <View className="flex-row flex-wrap gap-2">
              {anime.genres.map((genre) => (
                <View
                  key={genre}
                  className="rounded-full border border-border bg-surface px-3 py-2"
                >
                  <Text className="text-sm text-text-secondary">{genre}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Beschreibung */}
        {anime.description && (
          <View>
            <Text className="mb-3 text-lg font-bold text-text">
              Beschreibung
            </Text>

            <Text className="text-sm leading-6 text-text-secondary">
              {anime.description
                .replace(/<[^>]*>/g, "")
                .replace(/~!/g, "")
                .replace(/!~/g, "")}
            </Text>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}
