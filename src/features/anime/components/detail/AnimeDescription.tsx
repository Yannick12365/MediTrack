import { useState } from "react";
import { Pressable, Text, View } from "react-native";

interface AnimeDescriptionProps {
  description: string | null;
}

export default function AnimeDescription({
  description,
}: AnimeDescriptionProps) {
  const [expanded, setExpanded] = useState(false);

  const cleanDescription = description
    ?.replace(/<[^>]*>/g, "")
    .replace(/~!/g, "")
    .replace(/!~/g, "")
    .trim();

  if (!cleanDescription) {
    return null;
  }

  return (
    <View className="gap-3">
      <Text className="text-lg font-bold text-text">Beschreibung</Text>

      <Text
        className="text-sm leading-6 text-text-secondary"
        numberOfLines={expanded ? undefined : 5}
      >
        {cleanDescription}
      </Text>

      <Pressable
        onPress={() => setExpanded((previous) => !previous)}
        className="self-start"
      >
        <Text className="font-semibold text-primary-light">
          {expanded ? "Weniger anzeigen" : "Mehr anzeigen"}
        </Text>
      </Pressable>
    </View>
  );
}
