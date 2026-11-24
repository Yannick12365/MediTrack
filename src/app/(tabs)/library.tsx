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

import Pagination from "@/features/anime/components/Pagination";

import { getAnimeDetail } from "@/features/anime/api/anilist";
import { getAnimeFranchise } from "@/features/anime/services/animeFranchise";
import { useLibraryMedia } from "@/features/library/hooks/useLibraryMedia";

import { getAllMediaParts } from "@/database/mediaPartRepository";
import type { MediaRecord, MediaStatus } from "@/database/types";

import { colors } from "@/theme";
import type { MediaCategoryFilter, MediaStatusFilter } from "@/types/media";

const ITEMS_PER_PAGE = 10;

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
 */
async function loadLibraryFranchises(
  mediaItems: MediaRecord[],
): Promise<LibraryFranchiseData[]> {
  const franchises: LibraryFranchiseData[] = [];
  const processedAnimeIds = new Set<number>();

  for (const item of mediaItems) {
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

    if (processedAnimeIds.has(item.external_id)) {
      continue;
    }

    const anime = await getAnimeDetail(item.external_id);

    if (!anime) {
      throw new Error(
        `Anime mit der AniList-ID ${item.external_id} wurde nicht gefunden.`,
      );
    }

    const franchiseEntries = await getAnimeFranchise(anime);

    const externalIds = [
      ...new Set(franchiseEntries.map((entry) => entry.media.id)),
    ];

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
 * Berechnet den Status anhand der tatsächlich gespeicherten
 * Franchise-Bestandteile aus media_parts.
 */
function getFranchiseStatus(
  franchise: LibraryFranchiseData,
  allParts: Awaited<ReturnType<typeof getAllMediaParts>>,
): MediaStatus {
  const franchiseParts = allParts.filter(
    (part) =>
      part.source === franchise.source &&
      franchise.externalIds.includes(part.external_id),
  );

  const completedCount = franchiseParts.filter(
    (part) => part.status === "completed",
  ).length;

  if (
    franchise.totalTitleCount > 0 &&
    completedCount === franchise.totalTitleCount
  ) {
    return "completed";
  }

  if (franchiseParts.some((part) => part.status === "watching")) {
    return "watching";
  }

  return "planned";
}

export default function LibraryScreen() {
  const [category, setCategory] = useState<MediaCategoryFilter>("Alle");

  // Die Einzelansicht wird standardmäßig geöffnet.
  const [viewMode, setViewMode] = useState<LibraryViewMode>("individual");

  const [status, setStatus] = useState<MediaStatusFilter>("Alle");

  // Separate Seiten für beide Ansichten.
  const [franchisePage, setFranchisePage] = useState(1);
  const [individualPage, setIndividualPage] = useState(1);

  const handleCategoryChange = (nextCategory: MediaCategoryFilter) => {
    setCategory(nextCategory);
    setFranchisePage(1);
    setIndividualPage(1);
  };

  const handleStatusChange = (nextStatus: MediaStatusFilter) => {
    setStatus(nextStatus);
    setFranchisePage(1);
    setIndividualPage(1);
  };

  const allMediaQuery = useLibraryMedia();

  const allPartsQuery = useQuery({
    queryKey: ["anime-media-parts"],
    queryFn: getAllMediaParts,
  });

  const allMedia = allMediaQuery.data;
  const allParts = allPartsQuery.data;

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

  // --------------------------------------------------
  // Franchise-Berechnungen
  // --------------------------------------------------

  const allFranchiseCards = useMemo<LibraryFranchiseCardData[]>(() => {
    if (!allMedia || !allParts || !franchiseQuery.data) {
      return [];
    }

    return franchiseQuery.data.map((franchise) => ({
      ...franchise,
      status: getFranchiseStatus(franchise, allParts),
    }));
  }, [allMedia, allParts, franchiseQuery.data]);

  const franchiseCards = useMemo(() => {
    return allFranchiseCards.filter((franchise) => {
      const matchesCategory =
        category === "Alle" || franchise.category === category;

      const matchesStatus = status === "Alle" || franchise.status === status;

      return matchesCategory && matchesStatus;
    });
  }, [allFranchiseCards, category, status]);

  // Einträge der aktuellen Franchise-Seite.
  const visibleFranchiseCards = useMemo(() => {
    const startIndex = (franchisePage - 1) * ITEMS_PER_PAGE;

    return franchiseCards.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [franchiseCards, franchisePage]);

  const franchiseTotal = allFranchiseCards.length;

  const franchiseWatching = allFranchiseCards.filter(
    (item) => item.status === "watching",
  ).length;

  const franchiseCompleted = allFranchiseCards.filter(
    (item) => item.status === "completed",
  ).length;

  // --------------------------------------------------
  // Einzelansicht
  // --------------------------------------------------

  const mediaCategories = useMemo(() => {
    const categories = new Map<number, MediaRecord["category"]>();

    (allMedia ?? []).forEach((item) => {
      categories.set(item.id, item.category);
    });

    return categories;
  }, [allMedia]);

  // Jeder gespeicherte Bestandteil wird einzeln angezeigt.
  const individualParts = useMemo(() => {
    if (!allParts) {
      return [];
    }

    return allParts.filter((part) => {
      const partCategory = mediaCategories.get(part.media_id) ?? "Anime";

      const matchesCategory = category === "Alle" || partCategory === category;

      const matchesStatus = status === "Alle" || part.status === status;

      return matchesCategory && matchesStatus;
    });
  }, [allParts, mediaCategories, category, status]);

  // Einträge der aktuellen Einzelansicht-Seite.
  const visibleIndividualParts = useMemo(() => {
    const startIndex = (individualPage - 1) * ITEMS_PER_PAGE;

    return individualParts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [individualParts, individualPage]);

  // Statistiken zählen weiterhin alle Bestandteile.
  const individualTotal = allParts?.length ?? 0;

  const individualWatching =
    allParts?.filter((part) => part.status === "watching").length ?? 0;

  const individualCompleted =
    allParts?.filter((part) => part.status === "completed").length ?? 0;

  const hasFilters = category !== "Alle" || status !== "Alle";

  // --------------------------------------------------
  // Ladezustände
  // --------------------------------------------------

  const isLoading =
    allMediaQuery.isLoading ||
    allPartsQuery.isLoading ||
    (viewMode === "franchise" && franchiseQuery.isLoading);

  const isError =
    allMediaQuery.isError ||
    allPartsQuery.isError ||
    (viewMode === "franchise" && franchiseQuery.isError);

  const handleRetry = () => {
    void allMediaQuery.refetch();
    void allPartsQuery.refetch();

    if (viewMode === "franchise") {
      void franchiseQuery.refetch();
    }
  };

  return (
    <ScreenContainer>
      <View className="gap-7">
        <LibraryHeader />

        <LibraryViewToggle selectedView={viewMode} onViewChange={setViewMode} />

        <LibraryStats
          total={viewMode === "franchise" ? franchiseTotal : individualTotal}
          watching={
            viewMode === "franchise" ? franchiseWatching : individualWatching
          }
          completed={
            viewMode === "franchise" ? franchiseCompleted : individualCompleted
          }
          viewMode={viewMode}
        />

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Kategorie</Text>

          <LibraryCategoryFilter
            selectedCategory={category}
            onCategoryChange={handleCategoryChange}
          />
        </View>

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Status</Text>

          <LibraryStatusFilter
            selectedStatus={status}
            onStatusChange={handleStatusChange}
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
                {individualParts.length} Einträge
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
                {visibleFranchiseCards.map((item) => (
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

                <Pagination
                  currentPage={franchisePage}
                  hasNextPage={
                    franchisePage * ITEMS_PER_PAGE < franchiseCards.length
                  }
                  onPageChange={setFranchisePage}
                />
              </View>
            ) : (
              <LibraryEmptyState hasFilters={hasFilters} />
            )
          ) : individualParts.length > 0 ? (
            <View className="gap-3">
              {visibleIndividualParts.map((part) => (
                <LibraryMediaCard
                  key={part.id}
                  media={part}
                  category={mediaCategories.get(part.media_id) ?? "Anime"}
                />
              ))}

              <Pagination
                currentPage={individualPage}
                hasNextPage={
                  individualPage * ITEMS_PER_PAGE < individualParts.length
                }
                onPageChange={setIndividualPage}
              />
            </View>
          ) : (
            <LibraryEmptyState hasFilters={hasFilters} />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
