import ScreenContainer from "@/components/layout/ScreenContainer";
import SectionHeader from "@/components/layout/SectionHeader";
import AppIcon from "@/components/ui/AppIcon";
import { router } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

function SettingsItem({
  icon,
  title,
  description,
  onPress,
}: {
  icon: "info" | "settings" | "bookmark";
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-4 rounded-xl border border-border bg-surface p-4"
    >
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
        <AppIcon name={icon} size={22} color="#60A5FA" />
      </View>

      <View className="flex-1 gap-1">
        <Text className="font-semibold text-text">{title}</Text>
        <Text className="text-xs text-text-secondary">{description}</Text>
      </View>

      <AppIcon name="chevronRight" size={20} color="#6F7888" />
    </Pressable>
  );
}

export default function SettingsScreen() {
  return (
    <ScreenContainer>
      <View className="gap-7">
        <SectionHeader
          eyebrow="VERWALTUNG"
          title="Einstellungen"
          subtitle="Verwalte deine Daten und die App."
        />

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Datenverwaltung</Text>

          <SettingsItem
            icon="info"
            title="CSV importieren"
            description="Anime aus einer CSV-Datei übernehmen"
            onPress={() =>
              Alert.alert(
                "CSV-Import",
                "Der CSV-Import wird als Nächstes eingerichtet.",
              )
            }
          />

          <SettingsItem
            icon="bookmark"
            title="CSV exportieren"
            description="Deine Liste als CSV-Datei exportieren"
            onPress={() =>
              Alert.alert(
                "CSV-Export",
                "Der CSV-Export wird als Nächstes eingerichtet.",
              )
            }
          />
        </View>

        <View className="h-px bg-border" />

        <View className="gap-3">
          <Text className="text-base font-bold text-text">Entwicklung</Text>

          <SettingsItem
            icon="settings"
            title="Datenbank"
            description="Lokale Daten ansehen und Einträge verwalten"
            onPress={() => router.push("/dev-database")}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
