import { Text, View } from "react-native";

import type { GroupedAnimeContent } from "@/features/anime/utils/animeGrouping";

interface AnimeInfoProps {
  anime: GroupedAnimeContent;
  showStudios?: boolean;
  studios?: string[];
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

export default function AnimeInfo({
  anime,
  showStudios = false,
  studios = [],
}: AnimeInfoProps) {
  const statusLabels: Record<string, string> = {
    FINISHED: "Abgeschlossen",
    RELEASING: "Laufend",
    NOT_YET_RELEASED: "Noch nicht erschienen",
    CANCELLED: "Abgebrochen",
    HIATUS: "Pausiert",
  };

  const status = animeStatus(anime);

  const releaseDate = formatReleaseDate(anime);

  return (
    <View className="gap-3">
      <Text className="text-lg font-bold text-text">Informationen</Text>

      <View className="flex-row gap-3">
        <InfoItem
          label="Episoden"
          value={anime.episodes?.toString() ?? "Unbekannt"}
        />

        <InfoItem label="Status" value={statusLabels[status] ?? status} />
      </View>

      <View className="flex-row gap-3">
        <InfoItem label="Veröffentlichung" value={releaseDate} />

        <InfoItem label="Format" value={anime.format ?? "Unbekannt"} />
      </View>

      <View className="flex-row gap-3">
        <InfoItem
          label="Bewertung"
          value={
            anime.averageScore !== null
              ? `${(anime.averageScore / 10).toFixed(1)} / 10`
              : "Keine Bewertung"
          }
        />
      </View>

      {showStudios && (
        <View className="rounded-xl border border-border bg-surface p-4">
          <Text className="text-xs font-medium text-text-muted">
            Produktionsstudios
          </Text>

          <Text className="mt-2 text-base font-semibold text-text">
            {studios.join(", ") || "Keine Angaben verfügbar"}
          </Text>
        </View>
      )}
    </View>
  );
}

function animeStatus(anime: GroupedAnimeContent): string {
  return anime.status ?? "Unbekannt";
}

function formatReleaseDate(anime: GroupedAnimeContent): string {
  const { year, month, day } = anime.startDate;

  if (year === null) {
    return anime.seasonYear?.toString() ?? "Unbekannt";
  }

  if (month === null) {
    return year.toString();
  }

  if (day === null) {
    return `${String(month).padStart(2, "0")}.${year}`;
  }

  return `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}.${year}`;
}
