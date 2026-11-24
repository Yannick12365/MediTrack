import CategorySelector from "@/components/ui/CategorySelector";

import {
    MEDIA_CATEGORY_FILTERS,
    type MediaCategoryFilter,
} from "@/types/media";

interface LibraryCategoryFilterProps {
  selectedCategory: MediaCategoryFilter;
  onCategoryChange: (category: MediaCategoryFilter) => void;
}

export default function LibraryCategoryFilter({
  selectedCategory,
  onCategoryChange,
}: LibraryCategoryFilterProps) {
  return (
    <CategorySelector
      selectedCategory={selectedCategory}
      onCategoryChange={onCategoryChange}
      categories={MEDIA_CATEGORY_FILTERS}
    />
  );
}
