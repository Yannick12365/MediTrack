import { Text, View } from "react-native";

interface LibraryStatsProps {
  total: number;
  watching: number;
  completed: number;
}

export default function LibraryStats({
  total,
  watching,
  completed,
}: LibraryStatsProps) {
  const stats = [
    {
      label: "Gesamt",
      value: total,
    },
    {
      label: "Schaue ich",
      value: watching,
    },
    {
      label: "Abgeschlossen",
      value: completed,
    },
  ];

  return (
    <View className="flex-row gap-3">
      {stats.map((stat) => (
        <View
          key={stat.label}
          className="flex-1 rounded-2xl border border-border bg-surface p-3"
        >
          <Text className="text-2xl font-bold text-text">{stat.value}</Text>

          <Text className="mt-1 text-xs text-text-secondary" numberOfLines={1}>
            {stat.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
