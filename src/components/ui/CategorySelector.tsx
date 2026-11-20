import { MEDIA_CATEGORIES, type MediaCategory } from "@/types/media";
import { Pressable, Text, View } from "react-native";

type SelectableCategory = MediaCategory | "Alle";

interface CategorySelectorProps {
  selectedCategory: SelectableCategory;
  onCategoryChange: (category: SelectableCategory) => void;
  categories?: SelectableCategory[];
}

export default function CategorySelector({
  selectedCategory,
  onCategoryChange,
  categories = MEDIA_CATEGORIES,
}: CategorySelectorProps) {
  return (
    <View className="flex-row flex-wrap gap-3">
      {categories.map((category) => {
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
