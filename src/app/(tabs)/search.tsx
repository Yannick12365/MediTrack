import { Text, View } from "react-native";

export default function SearchScreen() {
  return (
    <View className="flex-1 bg-background px-6 pt-16">
      <Text className="text-3xl font-bold text-text">Suche</Text>

      <Text className="mt-2 text-text-secondary">
        Finde deine nächsten Lieblings-Anime.
      </Text>
    </View>
  );
}
