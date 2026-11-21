import { useState } from "react";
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
import { useLibraryMedia } from "@/features/library/hooks/useLibraryMedia";
import { colors } from "@/theme";
import type { MediaCategoryFilter, MediaStatusFilter } from "@/types/media";
import { router } from "expo-router";
export default function LibraryScreen() {
  const [category, setCategory] = useState<MediaCategoryFilter>("Alle");
  const [viewMode, setViewMode] = useState<LibraryViewMode>("franchise");
  const [status, setStatus] = useState<MediaStatusFilter>("Alle");

  const {
    data: media,
    isLoading,
    isError,
    refetch,
  } = useLibraryMedia({
    category: category === "Alle" ? undefined : category,
    status: status === "Alle" ? undefined : status,
  });

  const { data: allMedia } = useLibraryMedia();
  const totalCount = allMedia?.length ?? 0;

  const watchingCount =
    allMedia?.filter((item) => item.status === "watching").length ?? 0;

  const completedCount =
    allMedia?.filter((item) => item.status === "completed").length ?? 0;

  const hasFilters = category !== "Alle" || status !== "Alle";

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
                onPress={() => refetch()}
                className="rounded-xl bg-primary px-5 py-3"
              >
                <Text className="font-semibold text-white">
                  Erneut versuchen
                </Text>
              </Pressable>
            </View>
          ) : media && media.length > 0 ? (
            <View className="gap-3">
              {viewMode === "franchise"
                ? media.map((item) => (
                    <LibraryFranchiseCard
                      key={item.id}
                      title={item.title}
                      coverImage={item.cover_image}
                      status={item.status}
                      seasonCount={0}
                      movieCount={0}
                      specialCount={0}
                      onPress={() => {
                        if (item.source === "anilist") {
                          router.push(`/anime/${item.external_id}`);
                        }
                      }}
                    />
                  ))
                : media.map((item) => (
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
