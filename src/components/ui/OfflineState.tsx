import { Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

export default function OfflineState() {
  return (
    <View className="flex-1 items-center justify-center rounded-2xl border border-border bg-surface px-6 py-12">
      <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-surface-secondary">
        <AppIcon name="wifiOff" size={36} color={colors.primaryLight} />
      </View>

      <Text className="text-xl font-bold text-text">
        Keine Internetverbindung
      </Text>

      <Text className="mt-3 text-center text-sm leading-6 text-text-secondary">
        MediTrack kann gerade keine Verbindung zum Internet herstellen. Bitte
        überprüfe deine WLAN- oder mobilen Daten.
      </Text>
    </View>
  );
}
