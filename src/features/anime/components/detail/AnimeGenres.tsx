import { Text, View } from "react-native";

interface AnimeGenresProps {
  genres: string[];
}

export default function AnimeGenres({ genres }: AnimeGenresProps) {
  if (genres.length === 0) {
    return null;
  }

  return (
    <View className="gap-3">
      <Text className="text-lg font-bold text-text">Genres</Text>

      <View className="flex-row flex-wrap gap-2">
        {genres.map((genre) => (
          <View
            key={genre}
            className="rounded-full border border-border bg-surface px-4 py-2"
          >
            <Text className="text-sm font-medium text-text-secondary">
              {genre}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
