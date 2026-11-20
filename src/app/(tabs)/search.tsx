import ScreenContainer from "@/components/layout/ScreenContainer";
import SectionHeader from "@/components/layout/SectionHeader";
import OfflineState from "@/components/ui/OfflineState";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import CategorySelector from "@/components/ui/CategorySelector";
import EmptyState from "@/components/ui/EmptyState";
import SearchInput from "@/components/ui/SearchInput";

import AnimeCard from "@/features/anime/components/AnimeCard";
import Pagination from "@/features/anime/components/Pagination";
import { useAnimeSearch } from "@/features/anime/hooks/useAnimeSearch";

import { AniListMedia } from "@/features/anime/types/anilist";
import { colors } from "@/theme";
import type { MediaCategory } from "@/types/media";

export default function SearchScreen() {
  const [selectedCategory, setSelectedCategory] =
    useState<MediaCategory>("Anime");

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error } = useAnimeSearch(
    selectedCategory === "Anime" ? searchQuery : "",
    page,
  );

  const hasSearchQuery = searchQuery.trim().length > 0;
  const canSearch = searchQuery.trim().length >= 2;
  const { isConnected } = useNetworkStatus();

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setPage(1);
  }

  function handleCategoryChange(category: MediaCategory) {
    setSelectedCategory(category);
    setPage(1);
  }

  return (
    <ScreenContainer>
      <SectionHeader
        eyebrow="ENTDECKEN"
        title="Suche"
        subtitle="Finde deine nächsten Lieblings-Titel."
      />
      {isConnected === false ? (
        <OfflineState />
      ) : isConnected === null ? (
        <View className="items-center py-12">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          <SearchInput
            value={searchQuery}
            onChangeText={handleSearchChange}
            placeholder={`${selectedCategory} suchen ...`}
          />

          <View className="mb-8">
            <SectionHeader title="Kategorie" />

            <CategorySelector
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
            />
          </View>

          <SectionHeader title="Entdecken" />

          {selectedCategory !== "Anime" && (
            <EmptyState
              icon={
                <AppIcon name="compass" size={32} color={colors.primaryLight} />
              }
              title={`${selectedCategory} kommt später`}
              description="Aktuell bauen wir zuerst die Anime-Suche. Serien und Filme folgen anschließend."
            />
          )}

          {selectedCategory === "Anime" && !hasSearchQuery && (
            <EmptyState
              icon={
                <AppIcon name="compass" size={32} color={colors.primaryLight} />
              }
              title="Finde etwas Neues"
              description="Gib einen Titel ein, um Anime zu entdecken."
            />
          )}

          {selectedCategory === "Anime" && hasSearchQuery && !canSearch && (
            <EmptyState
              icon={
                <AppIcon name="compass" size={32} color={colors.primaryLight} />
              }
              title="Weiter suchen"
              description="Gib mindestens zwei Zeichen ein."
            />
          )}

          {selectedCategory === "Anime" && canSearch && isLoading && (
            <View className="items-center py-12">
              <ActivityIndicator size="large" color={colors.primary} />
              <Text className="mt-3 text-text-secondary">
                Anime werden gesucht ...
              </Text>
            </View>
          )}

          {selectedCategory === "Anime" && canSearch && isError && (
            <View className="rounded-xl border border-border bg-surface p-4">
              <Text className="font-semibold text-error">
                Suche fehlgeschlagen
              </Text>
              <Text className="mt-2 text-sm text-text-secondary">
                {error.message}
              </Text>
            </View>
          )}

          {selectedCategory === "Anime" &&
            canSearch &&
            !isLoading &&
            !isError &&
            data && (
              <View>
                {data.media.length > 0 ? (
                  <>
                    <View className="gap-3">
                      {data.media.map((anime: AniListMedia) => (
                        <AnimeCard
                          key={anime.id}
                          anime={anime}
                          onPress={() =>
                            router.push({
                              pathname: "/anime/[id]",
                              params: { id: String(anime.id) },
                            })
                          }
                        />
                      ))}
                    </View>

                    <Pagination
                      currentPage={data.pageInfo.currentPage}
                      hasNextPage={data.pageInfo.hasNextPage}
                      onPageChange={setPage}
                      disabled={isLoading}
                    />
                  </>
                ) : (
                  <EmptyState
                    icon={
                      <AppIcon
                        name="compass"
                        size={32}
                        color={colors.primaryLight}
                      />
                    }
                    title="Keine Ergebnisse"
                    description="Wir konnten leider keinen passenden Anime finden."
                  />
                )}
              </View>
            )}
        </>
      )}
    </ScreenContainer>
  );
}
