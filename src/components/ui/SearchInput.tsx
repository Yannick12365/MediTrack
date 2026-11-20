import { colors } from "@/theme";
import AppIcon from "@/components/ui/AppIcon";
import { Pressable, TextInput, View } from "react-native";

interface SearchInputProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
}

export default function SearchInput({
  value,
  onChangeText,
  placeholder = "Titel suchen ...",
}: SearchInputProps) {
  return (
    <View className="mb-7 flex-row items-center rounded-2xl border border-border bg-surface px-4">
      <AppIcon name="search" size={21} color={colors.textMuted} />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        className="ml-3 h-14 flex-1 text-base text-text"
      />

      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText("")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Suchtext löschen"
        >
          <AppIcon name="close" size={20} color={colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}
