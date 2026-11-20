import { Text, View } from "react-native";

import type { AniListAnimeDetail } from "@/features/anime/types/anilist";

interface AnimeInfoProps {
  anime: AniListAnimeDetail;
}

interface InfoItemProps {
  label: string;
  value: string;
}

function InfoItem({ label, value }: InfoItemProps) {
  return (
    <View className="flex-1 rounded-xl border border-border bg-surface p-4">
      <Text className="text-xs font-medium text-text-muted">{label}</Text>

      <Text className="mt-2 text-base font-semibold text-text">{value}</Text>
    </View>
  );
}

export default function AnimeInfo({ anime }: AnimeInfoProps) {
  const studioNames = anime.studios.nodes
    .map((studio) => studio.name)
    .join(", ");

  const statusLabels: Record<string, string> = {
    FINISHED: "Abgeschlossen",
    RELEASING: "Laufend",
    NOT_YET_RELEASED: "Noch nicht erschienen",
    CANCELLED: "Abgebrochen",
    HIATUS: "Pausiert",
  };

  const status = anime.status
    ? (statusLabels[anime.status] ?? anime.status)
    : "Unbekannt";

  return (
    <View className="gap-3">
      <Text className="text-lg font-bold text-text">Informationen</Text>

      <View className="flex-row gap-3">
        <InfoItem
          label="Episoden"
          value={anime.episodes?.toString() ?? "Unbekannt"}
        />

        <InfoItem label="Status" value={status} />
      </View>

      <View className="flex-row gap-3">
        <InfoItem
          label="Erscheinungsjahr"
          value={anime.seasonYear?.toString() ?? "Unbekannt"}
        />

        <InfoItem label="Format" value={anime.format ?? "Unbekannt"} />
      </View>

      <View className="rounded-xl border border-border bg-surface p-4">
        <Text className="text-xs font-medium text-text-muted">
          Produktionsstudios
        </Text>

        <Text className="mt-2 text-base font-semibold text-text">
          {studioNames || "Keine Angaben verfügbar"}
        </Text>
      </View>
    </View>
  );
}
