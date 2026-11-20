import { Compass } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import ScreenContainer from "@/components/layout/ScreenContainer";
import SectionHeader from "@/components/layout/SectionHeader";

import CategorySelector from "@/components/ui/CategorySelector";
import EmptyState from "@/components/ui/EmptyState";
import SearchInput from "@/components/ui/SearchInput";

import { colors } from "@/theme";
import { MediaCategory } from "@/types/media";

export default function SearchScreen() {
  const [selectedCategory, setSelectedCategory] =
    useState<MediaCategory>("Anime");

  const [searchQuery, setSearchQuery] = useState("");

  const hasSearchQuery = searchQuery.trim().length > 0;

  return (
    <ScreenContainer>
      <SectionHeader
        eyebrow="ENTDECKEN"
        title="Suche"
        subtitle="Finde deine nächsten Lieblings-Titel."
      />

      <SearchInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder={`${selectedCategory} suchen ...`}
      />

      <View className="mb-8">
        <SectionHeader title="Kategorie" />

        <CategorySelector
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
        />
      </View>

      <SectionHeader title="Entdecken" />

      <EmptyState
        icon={<Compass size={32} color={colors.primaryLight} />}
        title={hasSearchQuery ? "Bereit zum Suchen" : "Finde etwas Neues"}
        description={
          hasSearchQuery
            ? `Suche nach "${searchQuery}" in ${selectedCategory}.`
            : `Gib einen Titel ein, um ${selectedCategory} zu entdecken.`
        }
      />
    </ScreenContainer>
  );
}
