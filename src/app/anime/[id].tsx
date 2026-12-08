import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";

import AnimeContentSection from "@/features/anime/components/detail/AnimeContentSection";
import AnimeGenres from "@/features/anime/components/detail/AnimeGenres";
import AnimeHero from "@/features/anime/components/detail/AnimeHero";

import { useAnimeFranchise } from "@/features/anime/hooks/useAnimeFranchise";

import { colors } from "@/theme";

function getLastCheckedLabel(lastCheckedAt: string | null): string {
  if (!lastCheckedAt) return "Noch nicht geprüft";

  const checkedAt = Date.parse(lastCheckedAt);
  if (!Number.isFinite(checkedAt)) return "Noch nicht geprüft";

  const formattedDate = new Date(checkedAt).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return `Zuletzt geprüft: ${formattedDate}`;
}

export default function AnimeDetailScreen() {
  const { id, mode } = useLocalSearchParams<{
    id: string;
    mode?: string;
  }>();

  const isSingleMode = mode === "single";
  const isLibraryMode = mode === "library";

  const animeId = Number(id);

  const {
    data,
    isLoading,
    isError,
    refetch,
    refreshManually,
    isManuallyRefreshing,
    manualRefreshError,
    manualRefreshSuccess,
  } = useAnimeFranchise(animeId);

  if (isLoading) {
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

        {!isSingleMode ? (
          <View className="gap-2">
            <Pressable
              onPress={() => void refreshManually()}
              disabled={isManuallyRefreshing}
              className={`flex-row items-center gap-2 self-start rounded-lg border border-primary px-4 py-3 ${
                isManuallyRefreshing ? "opacity-60" : ""
              }`}
            >
              {isManuallyRefreshing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <AppIcon name="refresh" size={18} color={colors.primary} />
              )}

              <Text className="font-semibold text-primary">
                {isManuallyRefreshing
                  ? "Wird aktualisiert ..."
                  : "Franchise aktualisieren"}
              </Text>
            </Pressable>

            <Text className="text-sm text-text-secondary">
              {getLastCheckedLabel(data.lastCheckedAt)}
            </Text>

            {manualRefreshSuccess ? (
              <Text
                className="text-sm font-semibold"
                style={{ color: colors.success }}
              >
                Franchise erfolgreich aktualisiert.
              </Text>
            ) : null}

            {manualRefreshError ? (
              <Text
                className="text-sm font-semibold"
                style={{ color: colors.error }}
              >
                {manualRefreshError} Tippe auf „Franchise aktualisieren“, um es
                erneut zu versuchen. Die gespeicherten Daten bleiben verfügbar.
              </Text>
            ) : null}
          </View>
        ) : null}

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
              entries={[franchise.main, ...franchise.seasons]}
              anime={animeData}
            />

            <AnimeContentSection
              title="Filme"
              entries={franchise.movies}
              anime={animeData}
            />

            <AnimeContentSection
              title="Specials"
              entries={franchise.specials}
              anime={animeData}
            />

            <AnimeContentSection
              title="Weitere Inhalte"
              entries={franchise.other}
              anime={animeData}
            />
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}
