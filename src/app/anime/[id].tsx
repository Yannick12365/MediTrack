import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";

import AnimeContentSection from "@/features/anime/components/detail/AnimeContentSection";
import AnimeDescription from "@/features/anime/components/detail/AnimeDescription";
import AnimeGenres from "@/features/anime/components/detail/AnimeGenres";
import AnimeHero from "@/features/anime/components/detail/AnimeHero";
import AnimeInfo from "@/features/anime/components/detail/AnimeInfo";

import { useAnimeFranchise } from "@/features/anime/hooks/useAnimeFranchise";
import { colors } from "@/theme";

export default function AnimeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const animeId = Number(id);

  const { data, isLoading, isError, refetch } = useAnimeFranchise(animeId);

  if (isLoading) {
    return (
      <ScreenContainer safeAreaBottom>
        <View className="flex-1 items-center justify-center py-20">
          <ActivityIndicator size="large" color={colors.primary} />

          <Text className="mt-4 text-text-secondary">
            Anime und zugehörige Inhalte werden geladen ...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (isError || !data) {
    return (
      <ScreenContainer safeAreaBottom>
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

  const { anime, franchise } = data;

  return (
    <ScreenContainer safeAreaBottom>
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

        {/* Zusammengehörige Anime-Inhalte */}
        <View className="gap-6">
          <View className="gap-1">
            <Text className="text-xl font-bold text-text">Alle Inhalte</Text>

            <Text className="text-sm text-text-secondary">
              Zusammengehörige Einträge dieser Anime-Reihe
            </Text>
          </View>

          <AnimeContentSection
            title="Staffeln"
            entries={[franchise.main, ...franchise.seasons]}
          />

          <AnimeContentSection title="Filme" entries={franchise.movies} />

          <AnimeContentSection title="Specials" entries={franchise.specials} />

          <AnimeContentSection
            title="Weitere Inhalte"
            entries={franchise.other}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
