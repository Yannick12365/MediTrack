import { Text, View } from "react-native";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
}: SectionHeaderProps) {
  return (
    <View className="mb-7">
      {eyebrow && (
        <Text className="text-sm font-semibold uppercase tracking-widest text-primary-light">
          {eyebrow}
        </Text>
      )}

      <Text className="mt-2 text-3xl font-bold text-text">{title}</Text>

      {subtitle && (
        <Text className="mt-2 text-base text-text-secondary">{subtitle}</Text>
      )}
    </View>
  );
}
