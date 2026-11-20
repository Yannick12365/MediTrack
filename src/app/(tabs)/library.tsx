import { Text, View } from "react-native";

export default function LibraryScreen() {
  return (
    <View className="flex-1 bg-background px-6 pt-16">
      <Text className="text-3xl font-bold text-text">Meine Liste</Text>

      <Text className="mt-2 text-text-secondary">
        Hier findest du später deine gespeicherten Titel.
      </Text>
    </View>
  );
}
