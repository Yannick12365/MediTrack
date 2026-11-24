import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";

import LibraryCategoryFilter from "@/features/library/components/LibraryCategoryFilter";
import LibraryEmptyState from "@/features/library/components/LibraryEmptyState";
import LibraryFranchiseCard from "@/features/library/components/LibraryFranchiseCard";
import LibraryHeader from "@/features/library/components/LibraryHeader";
import LibraryMediaCard from "@/features/library/components/LibraryMediaCard";
import LibraryStats from "@/features/library/components/LibraryStats";
import LibraryStatusFilter from "@/features/library/components/LibraryStatusFilter";
import LibraryViewToggle, {
  type LibraryViewMode,
} from "@/features/library/components/LibraryViewToggle";

import { getAnimeDetail } from "@/features/anime/api/anilist";
import { getAnimeFranchise } from "@/features/anime/services/animeFranchise";
import { useLibraryMedia } from "@/features/library/hooks/useLibraryMedia";

import type { MediaRecord, MediaStatus } from "@/database/types";
import { colors } from "@/theme";
import type { MediaCategoryFilter, MediaStatusFilter } from "@/types/media";

interface LibraryFranchiseData {
  id: string;
  title: string;
  coverImage: string | null;
  source: MediaRecord["source"];
  externalIds: number[];
  primaryExternalId: number;
  category: MediaRecord["category"];
  totalTitleCount: number;
  seasonCount: number;
  movieCount: number;
  specialCount: number;
}

interface LibraryFranchiseCardData extends LibraryFranchiseData {
  status: MediaStatus;
}

/**
 * Lädt alle Titel eines Franchises über AniList.
 *
 * Wichtig:
 * Es werden auch Titel berücksichtigt, die nicht in der
 * eigenen Mediathek gespeichert sind.
 */
async function loadLibraryFranchises(
  mediaItems: MediaRecord[],
): Promise<LibraryFranchiseData[]> {
  const franchises: LibraryFranchiseData[] = [];
  const processedAnimeIds = new Set<number>();

  for (const item of mediaItems) {
    // Andere Quellen und Kategorien bleiben einzelne Einträge.
    if (item.source !== "anilist" || item.category !== "Anime") {
      franchises.push({
        id: `${item.source}-${item.external_id}`,
        title: item.title,
        coverImage: item.cover_image,
        source: item.source,
        externalIds: [item.external_id],
        primaryExternalId: item.external_id,
        category: item.category,
        totalTitleCount: 1,
        seasonCount: item.part_type === "season" ? 1 : 0,
        movieCount: item.part_type === "movie" ? 1 : 0,
        specialCount: item.part_type === "special" ? 1 : 0,
      });

      continue;
    }

    // Dieser Anime gehört bereits zu einem geladenen Franchise.
    if (processedAnimeIds.has(item.external_id)) {
      continue;
    }

    const anime = await getAnimeDetail(item.external_id);

    if (!anime) {
      throw new Error(
        `Anime mit der AniList-ID ${item.external_id} wurde nicht gefunden.`,
      );
    }

    // Alle zusammengehörigen Anime-Titel laden.
    const franchiseEntries = await getAnimeFranchise(anime);

    const externalIds = [
      ...new Set(franchiseEntries.map((entry) => entry.media.id)),
    ];

    // Alle Titel als verarbeitet markieren, damit kein Franchise
    // mehrfach angezeigt wird.
    externalIds.forEach((id) => processedAnimeIds.add(id));

    franchises.push({
      id: `anilist-${Math.min(...externalIds)}`,
      title:
        anime.title.english ??
        anime.title.romaji ??
        anime.title.native ??
        item.title,
      coverImage: anime.coverImage.large ?? item.cover_image,
      source: "anilist",
      externalIds,
      primaryExternalId: item.external_id,
      category: item.category,

      // Gesamtzahl aller Titel laut AniList.
      totalTitleCount: franchiseEntries.length,

      seasonCount: franchiseEntries.filter((entry) =>
        ["TV", "TV_SHORT"].includes(entry.media.format ?? ""),
      ).length,

      movieCount: franchiseEntries.filter(
        (entry) => entry.media.format === "MOVIE",
      ).length,

      specialCount: franchiseEntries.filter((entry) =>
        ["SPECIAL", "OVA", "ONA"].includes(entry.media.format ?? ""),
      ).length,
    });
  }

  return franchises;
}

/**
 * Berechnet den Franchise-Status anhand aller Titel.
 *
 * 1. Alle Titel abgeschlossen -> completed
 * 2. Mindestens ein Titel wird geschaut -> watching
 * 3. Ansonsten -> planned
 */
function getFranchiseStatus(
  franchise: LibraryFranchiseData,
  allMedia: MediaRecord[],
): MediaStatus {
  const savedTitles = allMedia.filter(
    (item) =>
      item.source === franchise.source &&
      franchise.externalIds.includes(item.external_id),
  );

  const completedCount = savedTitles.filter(
    (item) => item.status === "completed",
  ).length;

  // Nur wenn wirklich jeder Franchise-Titel abgeschlossen ist.
  if (
    franchise.totalTitleCount > 0 &&
    completedCount === franchise.totalTitleCount
  ) {
    return "completed";
  }

  // Schaue ich hat Vorrang vor Geplant und Abgeschlossen.
  if (savedTitles.some((item) => item.status === "watching")) {
    return "watching";
  }

  return "planned";
}

export default function LibraryScreen() {
  const [category, setCategory] = useState<MediaCategoryFilter>("Alle");
  const [viewMode, setViewMode] = useState<LibraryViewMode>("franchise");
  const [status, setStatus] = useState<MediaStatusFilter>("Alle");

  const filteredMediaQuery = useLibraryMedia({
    category: category === "Alle" ? undefined : category,
    status: status === "Alle" ? undefined : status,
  });

  const allMediaQuery = useLibraryMedia();

  const media = filteredMediaQuery.data;
  const allMedia = allMediaQuery.data;

  // Die ID-Liste ändert sich nur, wenn Titel hinzugefügt oder entfernt
  // werden. Statusänderungen lösen keine erneuten AniList-Abfragen aus.
  const mediaSignature = (allMedia ?? [])
    .map((item) => `${item.source}:${item.external_id}`)
    .sort()
    .join("|");

  const franchiseQuery = useQuery({
    queryKey: ["library-franchises", mediaSignature],
    queryFn: () => loadLibraryFranchises(allMedia ?? []),
    enabled: allMedia !== undefined,
    staleTime: 1000 * 60 * 10,
  });

  const franchiseCards = useMemo<LibraryFranchiseCardData[]>(() => {
    if (!allMedia || !franchiseQuery.data) {
      return [];
    }

    return franchiseQuery.data
      .map((franchise) => ({
        ...franchise,
        status: getFranchiseStatus(franchise, allMedia),
      }))
      .filter((franchise) => {
        const matchesCategory =
          category === "Alle" || franchise.category === category;

        const matchesStatus = status === "Alle" || franchise.status === status;

        return matchesCategory && matchesStatus;
      });
  }, [allMedia, franchiseQuery.data, category, status]);

  const totalCount = allMedia?.length ?? 0;

  const watchingCount =
    allMedia?.filter((item) => item.status === "watching").length ?? 0;

  const completedCount =
    allMedia?.filter((item) => item.status === "completed").length ?? 0;

  const hasFilters = category !== "Alle" || status !== "Alle";

  const isLoading =
    viewMode === "franchise"
      ? allMediaQuery.isLoading || franchiseQuery.isLoading
      : filteredMediaQuery.isLoading;

  const isError =
    viewMode === "franchise"
      ? allMediaQuery.isError || franchiseQuery.isError
      : filteredMediaQuery.isError;

  const handleRetry = () => {
    if (viewMode === "franchise") {
      void allMediaQuery.refetch();
      void franchiseQuery.refetch();
    } else {
      void filteredMediaQuery.refetch();
    }
  };

  return (
    <ScreenContainer>
      <View className="gap-7">
        <LibraryHeader />

        <LibraryViewToggle selectedView={viewMode} onViewChange={setViewMode} />

        <LibraryStats
          total={totalCount}
          watching={watchingCount}
          completed={completedCount}
          viewMode={viewMode}
        />

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Kategorie</Text>

          <LibraryCategoryFilter
            selectedCategory={category}
            onCategoryChange={setCategory}
          />
        </View>

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Status</Text>

          <LibraryStatusFilter
            selectedStatus={status}
            onStatusChange={setStatus}
          />
        </View>

        <View className="h-px bg-border" />

        <View className="gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-text">
              {viewMode === "franchise" ? "Deine Franchises" : "Deine Titel"}
            </Text>

            {!isLoading && !isError && viewMode === "individual" && (
              <Text className="text-sm text-text-muted">
                {media?.length ?? 0} Einträge
              </Text>
            )}
          </View>

          {isLoading ? (
            <View className="items-center gap-3 py-12">
              <ActivityIndicator size="large" color={colors.primary} />

              <Text className="text-sm text-text-secondary">
                Deine Liste wird geladen ...
              </Text>
            </View>
          ) : isError ? (
            <View className="items-center gap-3 rounded-2xl bg-surface p-6">
              <AppIcon name="wifiOff" size={32} color={colors.textMuted} />

              <Text className="text-center font-semibold text-text">
                Liste konnte nicht geladen werden
              </Text>

              <Pressable
                onPress={handleRetry}
                className="rounded-xl bg-primary px-5 py-3"
              >
                <Text className="font-semibold text-white">
                  Erneut versuchen
                </Text>
              </Pressable>
            </View>
          ) : viewMode === "franchise" ? (
            franchiseCards.length > 0 ? (
              <View className="gap-3">
                {franchiseCards.map((item) => (
                  <LibraryFranchiseCard
                    key={item.id}
                    title={item.title}
                    coverImage={item.coverImage}
                    status={item.status}
                    seasonCount={item.seasonCount}
                    movieCount={item.movieCount}
                    specialCount={item.specialCount}
                    onPress={() => {
                      if (item.source === "anilist") {
                        router.push(`/anime/${item.primaryExternalId}`);
                      }
                    }}
                  />
                ))}
              </View>
            ) : (
              <LibraryEmptyState hasFilters={hasFilters} />
            )
          ) : media && media.length > 0 ? (
            <View className="gap-3">
              {media.map((item) => (
                <LibraryMediaCard key={item.id} media={item} />
              ))}
            </View>
          ) : (
            <LibraryEmptyState hasFilters={hasFilters} />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
