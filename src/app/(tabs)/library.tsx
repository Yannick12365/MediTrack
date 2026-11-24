import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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

import { getAllMediaParts } from "@/database/mediaPartRepository";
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
 *
 * 1. Alle Titel abgeschlossen -> completed
 * 2. Mindestens ein Titel wird geschaut -> watching
 * 3. Ansonsten -> planned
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

  // Nur wenn die Anzahl abgeschlossener Titel exakt
  // der Gesamtzahl aller Franchise-Titel entspricht.
  if (
    franchise.totalTitleCount > 0 &&
    completedCount === franchise.totalTitleCount
  ) {
    return "completed";
  }

  // Schaue ich hat Vorrang vor Geplant.
  if (franchiseParts.some((part) => part.status === "watching")) {
    return "watching";
  }

  // Auch fehlende oder geplante Titel verhindern abgeschlossen.
  return "planned";
}

const ITEMS_PER_PAGE = 10;

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationControlsProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <View className="flex-row items-center justify-between pt-2">
      <Pressable
        onPress={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className={`rounded-xl px-4 py-2 ${currentPage <= 1 ? "bg-surface" : "bg-primary"}`}
      >
        <Text className={`font-semibold ${currentPage <= 1 ? "text-text-muted" : "text-white"}`}>
          Zurück
        </Text>
      </Pressable>
      <Text className="text-sm text-text-secondary">
        Seite {currentPage} von {totalPages}
      </Text>
      <Pressable
        onPress={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className={`rounded-xl px-4 py-2 ${currentPage >= totalPages ? "bg-surface" : "bg-primary"}`}
      >
        <Text className={`font-semibold ${currentPage >= totalPages ? "text-text-muted" : "text-white"}`}>
          Weiter
        </Text>
      </Pressable>
    </View>
  );
}

export default function LibraryScreen() {
  const [category, setCategory] = useState<MediaCategoryFilter>("Alle");
  const [viewMode, setViewMode] = useState<LibraryViewMode>("franchise");
  const [status, setStatus] = useState<MediaStatusFilter>("Alle");
  const [individualPage, setIndividualPage] = useState(1);
  const [franchisePage, setFranchisePage] = useState(1);

  useEffect(() => {
    setIndividualPage(1);
    setFranchisePage(1);
  }, [category, status]);

  const filteredMediaQuery = useLibraryMedia({
    category: category === "Alle" ? undefined : category,
    status: status === "Alle" ? undefined : status,
  });

  const allMediaQuery = useLibraryMedia();

  // Alle gespeicherten Staffeln, Filme und Specials laden.
  // Der Query-Key ist absichtlich ["anime-media-parts"],
  // damit die vorhandenen Status-Mutationen ihn invalidieren.
  const allPartsQuery = useQuery({
    queryKey: ["anime-media-parts"],
    queryFn: getAllMediaParts,
  });

  const media = filteredMediaQuery.data;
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

  const individualTotalPages = Math.max(
    1,
    Math.ceil((media?.length ?? 0) / ITEMS_PER_PAGE),
  );
  const currentIndividualPage = Math.min(individualPage, individualTotalPages);
  const paginatedMedia = (media ?? []).slice(
    (currentIndividualPage - 1) * ITEMS_PER_PAGE,
    currentIndividualPage * ITEMS_PER_PAGE,
  );

  const franchiseTotalPages = Math.max(
    1,
    Math.ceil(franchiseCards.length / ITEMS_PER_PAGE),
  );
  const currentFranchisePage = Math.min(franchisePage, franchiseTotalPages);
  const paginatedFranchiseCards = franchiseCards.slice(
    (currentFranchisePage - 1) * ITEMS_PER_PAGE,
    currentFranchisePage * ITEMS_PER_PAGE,
  );

  const franchiseTotal = allFranchiseCards.length;

  const franchiseWatching = allFranchiseCards.filter(
    (item) => item.status === "watching",
  ).length;

  const franchiseCompleted = allFranchiseCards.filter(
    (item) => item.status === "completed",
  ).length;

  const totalCount = allMedia?.length ?? 0;

  const watchingCount =
    allMedia?.filter((item) => item.status === "watching").length ?? 0;

  const completedCount =
    allMedia?.filter((item) => item.status === "completed").length ?? 0;

  const hasFilters = category !== "Alle" || status !== "Alle";

  const isLoading =
    viewMode === "franchise"
      ? allMediaQuery.isLoading ||
        allPartsQuery.isLoading ||
        franchiseQuery.isLoading
      : filteredMediaQuery.isLoading;

  const isError =
    viewMode === "franchise"
      ? allMediaQuery.isError || allPartsQuery.isError || franchiseQuery.isError
      : filteredMediaQuery.isError;

  const handleRetry = () => {
    if (viewMode === "franchise") {
      void allMediaQuery.refetch();
      void allPartsQuery.refetch();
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
          total={viewMode === "franchise" ? franchiseTotal : totalCount}
          watching={
            viewMode === "franchise" ? franchiseWatching : watchingCount
          }
          completed={
            viewMode === "franchise" ? franchiseCompleted : completedCount
          }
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
                {paginatedFranchiseCards.map((item) => (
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
                <PaginationControls
                  currentPage={currentFranchisePage}
                  totalPages={franchiseTotalPages}
                  onPageChange={setFranchisePage}
                />
              </View>
            ) : (
              <LibraryEmptyState hasFilters={hasFilters} />
            )
          ) : media && media.length > 0 ? (
            <View className="gap-3">
              {paginatedMedia.map((item) => (
                <LibraryMediaCard key={item.id} media={item} />
              ))}
              <PaginationControls
                currentPage={currentIndividualPage}
                totalPages={individualTotalPages}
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
