import { Pressable, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

export type MediaStatus = "planned" | "watching" | "completed";

interface MediaStatusSelectorProps {
  value: MediaStatus;
  onChange: (status: MediaStatus) => void;
}

const STATUS_OPTIONS: {
  value: MediaStatus;
  label: string;
}[] = [
  {
    value: "planned",
    label: "Geplant",
  },
  {
    value: "watching",
    label: "Schaue ich",
  },
  {
    value: "completed",
    label: "Abgeschlossen",
  },
];

export default function MediaStatusSelector({
  value,
  onChange,
}: MediaStatusSelectorProps) {
  return (
    <View className="gap-2">
      <Text className="font-semibold text-text">Dein Status</Text>

      {STATUS_OPTIONS.map((option) => {
        const isSelected = value === option.value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            className="flex-row items-center justify-between rounded-lg border p-3"
            style={{
              borderColor: isSelected ? colors.primary : colors.border,
              backgroundColor: isSelected
                ? `${colors.primary}1A`
                : colors.surfaceSecondary,
            }}
          >
            <Text
              className="font-medium"
              style={{
                color: isSelected ? colors.primary : colors.text,
              }}
            >
              {option.label}
            </Text>

            <View
              className="h-5 w-5 items-center justify-center rounded-full border"
              style={{
                borderColor: isSelected ? colors.primary : colors.textMuted,
                backgroundColor: isSelected ? colors.primary : "transparent",
              }}
            >
              {isSelected && (
                <AppIcon name="check" size={13} color={colors.white} />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
