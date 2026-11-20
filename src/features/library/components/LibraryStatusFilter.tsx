import { Pressable, Text, View } from "react-native";

import {
    MEDIA_STATUS_FILTERS,
    MEDIA_STATUS_LABELS,
    type MediaStatusFilter,
} from "@/types/media";

interface LibraryStatusFilterProps {
  selectedStatus: MediaStatusFilter;
  onStatusChange: (status: MediaStatusFilter) => void;
}

export default function LibraryStatusFilter({
  selectedStatus,
  onStatusChange,
}: LibraryStatusFilterProps) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {MEDIA_STATUS_FILTERS.map((status) => {
        const active = selectedStatus === status;

        const label = status === "Alle" ? "Alle" : MEDIA_STATUS_LABELS[status];

        return (
          <Pressable
            key={status}
            onPress={() => onStatusChange(status)}
            className={`rounded-xl px-4 py-2.5 ${
              active ? "bg-primary" : "bg-surface"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                active ? "text-white" : "text-text-secondary"
              }`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
