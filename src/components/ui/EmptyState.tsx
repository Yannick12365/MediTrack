import type { ReactNode } from "react";
import { Text, View } from "react-native";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
}

export default function EmptyState({
  icon,
  title,
  description,
}: EmptyStateProps) {
  return (
    <View className="items-center rounded-2xl border border-border bg-surface px-6 py-12">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-surface-secondary">
        {icon}
      </View>

      <Text className="text-center text-lg font-semibold text-text">
        {title}
      </Text>

      <Text className="mt-2 text-center text-sm leading-6 text-text-secondary">
        {description}
      </Text>
    </View>
  );
}
