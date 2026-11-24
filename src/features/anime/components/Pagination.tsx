import { Pressable, Text, View } from "react-native";

import { colors } from "@/theme";

interface PaginationProps {
  currentPage: number;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export default function Pagination({
  currentPage,
  hasNextPage,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  return (
    <View className="mt-6 flex-row items-center justify-between">
      <Pressable
        disabled={currentPage <= 1 || disabled}
        onPress={() => onPageChange(currentPage - 1)}
        className="rounded-lg border border-border bg-surface px-4 py-3"
        style={{
          opacity: currentPage <= 1 || disabled ? 0.4 : 1,
        }}
      >
        <Text className="font-semibold text-text">Zurück</Text>
      </Pressable>

      <Text className="text-sm text-text-secondary">Seite {currentPage}</Text>

      <Pressable
        disabled={!hasNextPage || disabled}
        onPress={() => onPageChange(currentPage + 1)}
        className="rounded-lg border border-border bg-surface px-4 py-3"
        style={{
          opacity: !hasNextPage || disabled ? 0.4 : 1,
        }}
      >
        <Text className="font-semibold" style={{ color: colors.primaryLight }}>
          Weiter
        </Text>
      </Pressable>
    </View>
  );
}
