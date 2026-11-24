import { Pressable, Text, View } from "react-native";

export type LibraryViewMode = "franchise" | "individual";

interface LibraryViewToggleProps {
  selectedView: LibraryViewMode;
  onViewChange: (view: LibraryViewMode) => void;
}

export default function LibraryViewToggle({
  selectedView,
  onViewChange,
}: LibraryViewToggleProps) {
  const options: { label: string; value: LibraryViewMode }[] = [
    { label: "Franchise", value: "franchise" },
    { label: "Einzeln", value: "individual" },
  ];

  return (
    <View className="flex-row rounded-2xl bg-surface p-1">
      {options.map((option) => {
        const active = selectedView === option.value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onViewChange(option.value)}
            className={`flex-1 items-center rounded-xl px-4 py-3 ${
              active ? "bg-primary" : ""
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                active ? "text-white" : "text-text-secondary"
              }`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
