import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";

import AnimeDescription from "@/features/anime/components/detail/AnimeDescription";
import AnimeGenres from "@/features/anime/components/detail/AnimeGenres";
import AnimeHero from "@/features/anime/components/detail/AnimeHero";
import AnimeInfo from "@/features/anime/components/detail/AnimeInfo";

import { useAnimeDetail } from "@/features/anime/hooks/useAnimeDetail";
import { colors } from "@/theme";

export default function AnimeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const animeId = Number(id);

  const { data: anime, isLoading, isError, refetch } = useAnimeDetail(animeId);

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
        <View className="flex-1 items-center justify-center gap-4 py-20">
          <AppIcon name="wifiOff" size={36} color={colors.textMuted} />

          <Text className="text-xl font-bold text-text">
            Anime konnte nicht geladen werden
          </Text>

          <Text className="text-center text-text-secondary">
            Bitte überprüfe deine Internetverbindung und versuche es erneut.
          </Text>

          <Pressable
            onPress={() => refetch()}
            className="rounded-xl bg-primary px-5 py-3"
          >
            <Text className="font-semibold text-white">Erneut versuchen</Text>
          </Pressable>

          <Pressable onPress={() => router.back()}>
            <Text className="font-semibold text-text-secondary">
              Zurück zur Suche
            </Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View className="gap-8">
        {/* Zurück-Button */}
        <Pressable
          onPress={() => router.back()}
          className="flex-row items-center gap-2 self-start"
        >
          <AppIcon name="chevronLeft" size={22} color={colors.primaryLight} />

          <Text className="font-semibold text-text">Zurück zur Suche</Text>
        </Pressable>

        {/* Anime-Kopfbereich */}
        <AnimeHero anime={anime} />

        {/* Anime-Informationen */}
        <AnimeInfo anime={anime} />

        {/* Genres */}
        <AnimeGenres genres={anime.genres} />

        {/* Beschreibung */}
        <AnimeDescription description={anime.description} />
      </View>
    </ScreenContainer>
  );
}
