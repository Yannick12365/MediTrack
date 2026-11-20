import { useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import AppIcon from "@/components/ui/AppIcon";

import type { MediaRecord, MediaStatus } from "@/database/types";
import { useLibraryMedia } from "@/features/library/hooks/useLibraryMedia";
import type { MediaCategory } from "@/types/media";

import { colors } from "@/theme";

type CategoryFilter = MediaCategory | "Alle";
type StatusFilter = MediaStatus | "Alle";

const categories: CategoryFilter[] = ["Alle", "Anime", "Serien", "Filme"];

const statuses: { value: StatusFilter; label: string }[] = [
  { value: "Alle", label: "Alle" },
  { value: "planned", label: "Geplant" },
  { value: "watching", label: "Schaue ich" },
  { value: "completed", label: "Abgeschlossen" },
];

const statusLabels: Record<MediaStatus, string> = {
  planned: "Geplant",
  watching: "Schaue ich",
  completed: "Abgeschlossen",
};

function FilterButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-xl px-4 py-2.5 ${
        active ? "bg-primary" : "bg-surface"
      }`}
    >
      <Text
        className={`text-sm font-semibold ${
          active ? "text-white" : "text-text-secondary"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function MediaCard({ media }: { media: MediaRecord }) {
  const hasEpisodeCount =
    media.total_episodes !== null && media.total_episodes > 0;

  const progressPercentage = hasEpisodeCount
    ? Math.min((media.progress / media.total_episodes!) * 100, 100)
    : 0;

  return (
    <View className="flex-row gap-4 rounded-2xl border border-border bg-surface p-3">
      {media.cover_image ? (
        <Image
          source={{ uri: media.cover_image }}
          className="h-32 w-24 rounded-xl bg-surface-secondary"
          resizeMode="cover"
        />
      ) : (
        <View className="h-32 w-24 items-center justify-center rounded-xl bg-surface-secondary">
          <AppIcon name="bookmark" size={28} color={colors.textMuted} />
        </View>
      )}

      <View className="flex-1 justify-center gap-2">
        <Text className="text-base font-bold text-text" numberOfLines={2}>
          {media.title}
        </Text>

        <Text className="text-xs text-text-secondary">{media.category}</Text>

        <View className="self-start rounded-lg bg-surface-secondary px-2.5 py-1">
          <Text className="text-xs font-semibold text-primary-light">
            {statusLabels[media.status]}
          </Text>
        </View>

        {hasEpisodeCount && (
          <View className="mt-1 gap-1.5">
            <View className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
              <View
                className="h-full rounded-full bg-primary"
                style={{ width: `${progressPercentage}%` }}
              />
            </View>

            <Text className="text-xs text-text-muted">
              {media.progress} / {media.total_episodes} Folgen
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default function LibraryScreen() {
  const [category, setCategory] = useState<CategoryFilter>("Alle");
  const [status, setStatus] = useState<StatusFilter>("Alle");

  const {
    data: media,
    isLoading,
    isError,
    refetch,
  } = useLibraryMedia({
    category: category === "Alle" ? undefined : category,
    status: status === "Alle" ? undefined : status,
  });

  return (
    <ScreenContainer>
      <View className="gap-7">
        {/* Seitenkopf */}
        <View className="gap-2">
          <Text className="text-sm font-bold uppercase tracking-widest text-primary-light">
            Deine Sammlung
          </Text>

          <Text className="text-3xl font-bold text-text">Meine Liste</Text>

          <Text className="text-sm text-text-secondary">
            Alle deine Anime, Serien und Filme an einem Ort.
          </Text>
        </View>

        {/* Kategorien */}
        <View className="gap-3">
          <Text className="text-base font-bold text-text">Kategorie</Text>

          <View className="flex-row flex-wrap gap-2">
            {categories.map((item) => (
              <FilterButton
                key={item}
                label={item}
                active={category === item}
                onPress={() => setCategory(item)}
              />
            ))}
          </View>
        </View>

        {/* Status */}
        <View className="gap-3">
          <Text className="text-base font-bold text-text">Status</Text>

          <View className="flex-row flex-wrap gap-2">
            {statuses.map((item) => (
              <FilterButton
                key={item.value}
                label={item.label}
                active={status === item.value}
                onPress={() => setStatus(item.value)}
              />
            ))}
          </View>
        </View>

        {/* Trennlinie */}
        <View className="h-px bg-border" />

        {/* Ergebnisliste */}
        <View className="gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-text">Deine Titel</Text>

            {!isLoading && !isError && (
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
              {media.map((item) => (
                <MediaCard key={item.id} media={item} />
              ))}
            </View>
          ) : (
            <View className="items-center gap-4 rounded-2xl border border-border bg-surface p-7">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-surface-secondary">
                <AppIcon
                  name="bookmark"
                  size={30}
                  color={colors.primaryLight}
                />
              </View>

              <View className="gap-2">
                <Text className="text-center text-lg font-bold text-text">
                  Noch keine Titel vorhanden
                </Text>

                <Text className="text-center text-sm leading-6 text-text-secondary">
                  Speichere Anime, Serien oder Filme über die Suche. Deine
                  Sammlung wird hier automatisch angezeigt.
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
