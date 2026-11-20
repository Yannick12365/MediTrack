import { MEDIA_CATEGORIES, type MediaCategory } from "@/types/media";
import { Pressable, Text, View } from "react-native";

interface CategorySelectorProps {
  selectedCategory: MediaCategory;
  onCategoryChange: (category: MediaCategory) => void;
}

export default function CategorySelector({
  selectedCategory,
  onCategoryChange,
}: CategorySelectorProps) {
  return (
    <View className="flex-row gap-3">
      {MEDIA_CATEGORIES.map((category) => {
        const isSelected = selectedCategory === category;

        return (
          <Pressable
            key={category}
            onPress={() => onCategoryChange(category)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            className={`flex-1 items-center rounded-xl border py-3 ${
              isSelected
                ? "border-primary bg-primary"
                : "border-border bg-surface"
            }`}
          >
            <Text
              className={`font-semibold ${
                isSelected ? "text-white" : "text-text-secondary"
              }`}
            >
              {category}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
