import { colors } from "@/theme";
import { Text, View } from "react-native";

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <View className="w-full rounded-2xl border border-border bg-surface p-6">
        <Text className="text-3xl font-bold text-text">MediTrack</Text>

        <Text className="mt-2 text-text-secondary">
          Dein persönlicher Anime Tracker
        </Text>

        <View className="mt-6 rounded-xl bg-primary p-4">
          <Text className="text-center font-bold text-white">
            NativeWind funktioniert!
          </Text>
        </View>

        <Text style={{ color: colors.primaryLight }} className="mt-4">
          Theme funktioniert ebenfalls!
        </Text>
      </View>
    </View>
  );
}
