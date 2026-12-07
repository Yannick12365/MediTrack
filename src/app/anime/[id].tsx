import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";

import AnimeContentSection from "@/features/anime/components/detail/AnimeContentSection";
import AnimeGenres from "@/features/anime/components/detail/AnimeGenres";
import AnimeHero from "@/features/anime/components/detail/AnimeHero";

import { useAnimeFranchise } from "@/features/anime/hooks/useAnimeFranchise";
import { getSavedAnimeIdsForFranchise } from "@/database/animeFranchiseRepository";

import { colors } from "@/theme";

export default function AnimeDetailScreen() {
  const { id, mode } = useLocalSearchParams<{
    id: string;
    mode?: string;
  }>();

  const isSingleMode = mode === "single";
  const isLibraryMode = mode === "library";

  const animeId = Number(id);

  const { data, isLoading, isError, refetch } = useAnimeFranchise(animeId);

  const franchiseAnimeIds = data
    ? [
        data.franchise.main.id,
        ...data.franchise.seasons.map((entry) => entry.id),
        ...data.franchise.movies.map((entry) => entry.id),
        ...data.franchise.specials.map((entry) => entry.id),
        ...data.franchise.other.map((entry) => entry.id),
      ]
    : [];

  const { data: savedAnimeIds, isLoading: isLoadingSavedIds } = useQuery({
    queryKey: ["franchise-saved-anime", animeId, franchiseAnimeIds],
    queryFn: () => getSavedAnimeIdsForFranchise(franchiseAnimeIds),
    enabled: isLibraryMode && !!data,
  });

  if (isLoading || (isLibraryMode && isLoadingSavedIds)) {
    return (
      <ScreenContainer safeAreaBottom>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator size="large" color={colors.primary} />

          <Text className="text-text-secondary">
            Anime und zugehörige Inhalte werden geladen ...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (isError || !data) {
    return (
      <ScreenContainer safeAreaBottom>
        <View className="flex-1 items-center justify-center gap-4">
          <AppIcon name="wifiOff" size={40} color={colors.textSecondary} />

          <Text className="text-xl font-bold text-text">
            Anime konnte nicht geladen werden
          </Text>

          <Text className="text-center text-text-secondary">
            Bitte überprüfe deine Internetverbindung und versuche es erneut.
          </Text>

          <Pressable
            onPress={() => refetch()}
            className="rounded-lg bg-primary px-5 py-3"
          >
            <Text className="font-semibold text-white">Erneut versuchen</Text>
          </Pressable>

          <Pressable
            onPress={() => router.back()}
            className="rounded-lg border border-border px-5 py-3"
          >
            <Text className="font-semibold text-text">Zurück zur Suche</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  const { anime, franchise } = data;
  const savedIdSet = new Set(savedAnimeIds ?? []);
  const visibleMainAndSeasons = [
    ...(isLibraryMode && !savedIdSet.has(franchise.main.id) ? [] : [franchise.main]),
    ...franchise.seasons.filter((entry) => !isLibraryMode || savedIdSet.has(entry.id)),
  ];
  const visibleMovies = franchise.movies.filter(
    (entry) => !isLibraryMode || savedIdSet.has(entry.id),
  );
  const visibleSpecials = franchise.specials.filter(
    (entry) => !isLibraryMode || savedIdSet.has(entry.id),
  );
  const visibleOther = franchise.other.filter(
    (entry) => !isLibraryMode || savedIdSet.has(entry.id),
  );

  const selectedEntry = [
    franchise.main,
    ...franchise.seasons,
    ...franchise.movies,
    ...franchise.specials,
    ...franchise.other,
  ].find((entry) => entry.id === animeId);

  const animeData = {
    id: anime.id,
    title:
      anime.title.english ??
      anime.title.romaji ??
      anime.title.native ??
      "Unbekannter Titel",
    coverImage: anime.coverImage.large,
  };

  return (
    <ScreenContainer safeAreaBottom>
      <View className="gap-8">
        <Pressable
          onPress={() => router.back()}
          className="flex-row items-center gap-2 self-start"
        >
          <AppIcon name="chevronLeft" color={colors.primary} />

          <Text className="font-semibold text-primary">Zurück</Text>
        </Pressable>

        {/* Hauptbild und Titel des Gesamtwerks */}
        <AnimeHero anime={anime} />

        {/* Genres des Gesamtwerks */}
        <AnimeGenres genres={anime.genres} />

        {/* Einzelne Staffeln, Filme und Specials */}
        {isSingleMode ? (
          selectedEntry && (
            <AnimeContentSection
              title="Dein Eintrag"
              entries={[selectedEntry]}
              anime={animeData}
              alwaysExpanded
            />
          )
        ) : (
          <View className="gap-6">
            <View className="gap-1">
              <Text className="text-xl font-bold text-text">Alle Inhalte</Text>

              <Text className="text-sm text-text-secondary">
                Füge einzelne Staffeln, Filme und Specials zu deiner
                persönlichen Liste hinzu und verwalte deinen Fortschritt.
              </Text>
            </View>

            <AnimeContentSection
              title="Staffeln"
              entries={visibleMainAndSeasons}
              anime={animeData}
            />

            <AnimeContentSection
              title="Filme"
              entries={visibleMovies}
              anime={animeData}
            />

            <AnimeContentSection
              title="Specials"
              entries={visibleSpecials}
              anime={animeData}
            />

            <AnimeContentSection
              title="Weitere Inhalte"
              entries={visibleOther}
              anime={animeData}
            />
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}
