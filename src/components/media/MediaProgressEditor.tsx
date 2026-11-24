import { Pressable, Text, TextInput, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

interface MediaProgressEditorProps {
  progress: number;
  totalEpisodes: number | null;
  onChange: (progress: number) => void;
}

export default function MediaProgressEditor({
  progress,
  totalEpisodes,
  onChange,
}: MediaProgressEditorProps) {
  const safeProgress = Math.max(
    0,
    totalEpisodes !== null ? Math.min(progress, totalEpisodes) : progress,
  );

  const percentage =
    totalEpisodes !== null && totalEpisodes > 0
      ? Math.round((safeProgress / totalEpisodes) * 100)
      : 0;

  function handleChange(value: string) {
    if (value === "") {
      onChange(0);
      return;
    }

    const parsedValue = Number.parseInt(value.replace(/[^0-9]/g, ""), 10);

    if (Number.isNaN(parsedValue)) {
      return;
    }

    onChange(
      totalEpisodes !== null
        ? Math.min(parsedValue, totalEpisodes)
        : parsedValue,
    );
  }

  function changeProgress(amount: number) {
    const nextProgress = Math.max(
      0,
      totalEpisodes !== null
        ? Math.min(safeProgress + amount, totalEpisodes)
        : safeProgress + amount,
    );

    onChange(nextProgress);
  }

  return (
    <View className="gap-4 rounded-xl border border-border bg-surfaceSecondary p-4">
      <View className="gap-1">
        <Text className="font-semibold text-text">Dein Fortschritt</Text>

        <Text className="text-sm text-text-secondary">
          Wie viele Folgen hast du bereits geschaut?
        </Text>
      </View>

      {/* Fortschrittsanzeige */}
      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-text-secondary">
            {safeProgress} / {totalEpisodes ?? "?"} Folgen
          </Text>

          <Text className="font-semibold text-primary">
            {totalEpisodes !== null && totalEpisodes > 0
              ? `${percentage} %`
              : "–"}
          </Text>
        </View>

        <View className="h-2 overflow-hidden rounded-full bg-border">
          <View
            className="h-full rounded-full bg-primary"
            style={{ width: `${percentage}%` }}
          />
        </View>
      </View>

      {/* Episoden einstellen */}
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => changeProgress(-1)}
          disabled={safeProgress <= 0}
          className="h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface"
        >
          <AppIcon name="minus" color={colors.text} />
        </Pressable>

        <TextInput
          value={String(safeProgress)}
          onChangeText={handleChange}
          keyboardType="number-pad"
          selectTextOnFocus
          className="h-11 flex-1 rounded-lg border border-border bg-surface px-3 text-center font-semibold text-text"
          style={{
            color: colors.text,
            fontSize: 16,
          }}
        />

        <Pressable
          onPress={() => changeProgress(1)}
          disabled={totalEpisodes !== null && safeProgress >= totalEpisodes}
          className="h-11 w-11 items-center justify-center rounded-lg bg-primary"
        >
          <AppIcon name="plus" color={colors.white} />
        </Pressable>
      </View>

      <Text className="text-xs text-text-secondary">
        Du kannst die Folge direkt eingeben oder Plus und Minus verwenden.
      </Text>
    </View>
  );
}
