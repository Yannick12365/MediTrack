import { Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

interface LibraryEmptyStateProps {
  hasFilters: boolean;
}

export default function LibraryEmptyState({
  hasFilters,
}: LibraryEmptyStateProps) {
  return (
    <View className="items-center gap-4 rounded-2xl border border-border bg-surface p-7">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-surface-secondary">
        <AppIcon name="bookmark" size={30} color={colors.primaryLight} />
      </View>

      <View className="gap-2">
        <Text className="text-center text-lg font-bold text-text">
          {hasFilters ? "Keine passenden Titel" : "Noch keine Titel vorhanden"}
        </Text>

        <Text className="text-center text-sm leading-6 text-text-secondary">
          {hasFilters
            ? "Für deine ausgewählten Filter wurden keine Einträge gefunden."
            : "Speichere Anime, Serien oder Filme über die Suche. Deine Sammlung wird hier automatisch angezeigt."}
        </Text>
      </View>
    </View>
  );
}
