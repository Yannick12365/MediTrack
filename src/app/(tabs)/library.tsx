import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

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
import { useLibraryMedia } from "@/features/library/hooks/useLibraryMedia";

import { getLibraryFranchises } from "@/database/animeFranchiseRepository";
import { getAllMediaParts } from "@/database/mediaPartRepository";
import type { MediaRecord } from "@/database/types";

import { colors } from "@/theme";
import type { MediaCategoryFilter, MediaStatusFilter } from "@/types/media";

const ITEMS_PER_PAGE = 10;

export default function LibraryScreen() {
  const [category, setCategory] = useState<MediaCategoryFilter>("Alle");
  const [viewMode, setViewMode] = useState<LibraryViewMode>("individual");
  const [status, setStatus] = useState<MediaStatusFilter>("Alle");
  const [franchisePage, setFranchisePage] = useState(1);
  const [individualPage, setIndividualPage] = useState(1);
  const [search, setSearch] = useState("");

  const handleCategoryChange = (nextCategory: MediaCategoryFilter) => {
    setCategory(nextCategory);
    setFranchisePage(1);
    setIndividualPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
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
  const franchiseQuery = useQuery({
    queryKey: ["library-franchises"],
    queryFn: getLibraryFranchises,
  });

  const allMedia = allMediaQuery.data;
  const allParts = allPartsQuery.data;
  const allFranchiseCards = franchiseQuery.data ?? [];
  const normalizedSearch = search.trim().toLowerCase();

  const franchiseCards = useMemo(
    () =>
      allFranchiseCards.filter((franchise) => {
        const matchesSearch =
          !normalizedSearch ||
          franchise.title.toLowerCase().includes(normalizedSearch);

        const matchesCategory =
          category === "Alle" || franchise.category === category;

        const matchesStatus = status === "Alle" || franchise.status === status;

        return matchesSearch && matchesCategory && matchesStatus;
      }),
    [allFranchiseCards, category, status, normalizedSearch],
  );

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

  const mediaCategories = useMemo(() => {
    const categories = new Map<number, MediaRecord["category"]>();
    (allMedia ?? []).forEach((item) => categories.set(item.id, item.category));
    return categories;
  }, [allMedia]);

  const individualParts = useMemo(() => {
    if (!allParts) return [];

    return allParts.filter((part) => {
      const partCategory = mediaCategories.get(part.media_id) ?? "Anime";

      const matchesSearch =
        !normalizedSearch ||
        part.title.toLowerCase().includes(normalizedSearch);

      const matchesCategory = category === "Alle" || partCategory === category;

      const matchesStatus = status === "Alle" || part.status === status;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [allParts, mediaCategories, category, status, normalizedSearch]);

  const visibleIndividualParts = useMemo(() => {
    const startIndex = (individualPage - 1) * ITEMS_PER_PAGE;
    return individualParts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [individualParts, individualPage]);

  const individualTotal = allParts?.length ?? 0;
  const individualWatching =
    allParts?.filter((part) => part.status === "watching").length ?? 0;
  const individualCompleted =
    allParts?.filter((part) => part.status === "completed").length ?? 0;

  const hasFilters =
    category !== "Alle" || status !== "Alle" || normalizedSearch.length > 0;
  const isLoading =
    allMediaQuery.isLoading ||
    allPartsQuery.isLoading ||
    franchiseQuery.isLoading;
  const isError =
    allMediaQuery.isError || allPartsQuery.isError || franchiseQuery.isError;

  const handleRetry = () => {
    void allMediaQuery.refetch();
    void allPartsQuery.refetch();
    void franchiseQuery.refetch();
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

        <View className="flex-row items-center rounded-xl border border-border bg-surface px-4">
          <TextInput
            value={search}
            onChangeText={handleSearchChange}
            placeholder="Titel suchen ..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            className="min-h-12 flex-1 py-3 text-base text-text"
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => handleSearchChange("")}
              accessibilityRole="button"
              accessibilityLabel="Suche löschen"
              className="ml-2 rounded-full px-2 py-1"
            >
              <Text className="text-lg font-semibold text-text-muted">×</Text>
            </Pressable>
          )}
        </View>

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
                      router.push({
                        pathname: "/anime/[id]",
                        params: {
                          id: String(item.primaryExternalId),
                          mode: "library",
                        },
                      });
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
