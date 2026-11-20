import { useEffect, useState } from "react";
import {
    LayoutAnimation,
    Modal,
    Platform,
    Pressable,
    Text,
    UIManager,
    View,
} from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";

import MediaProgressEditor from "./MediaProgressEditor";
import MediaStatusSelector, { type MediaStatus } from "./MediaStatusSelector";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface MediaProgressModalProps {
  visible: boolean;
  title: string;
  totalEpisodes: number | null;
  showProgress: boolean;
  initialStatus?: MediaStatus;
  initialProgress?: number;
  onClose: () => void;
  onConfirm: (status: MediaStatus, progress: number) => void;
}

export default function MediaProgressModal({
  visible,
  title,
  totalEpisodes,
  showProgress,
  initialStatus = "planned",
  initialProgress = 0,
  onClose,
  onConfirm,
}: MediaProgressModalProps) {
  const [selectedStatus, setSelectedStatus] =
    useState<MediaStatus>(initialStatus);

  const [progress, setProgress] = useState(initialProgress);

  useEffect(() => {
    if (visible) {
      setSelectedStatus(initialStatus);
      setProgress(initialProgress);
    }
  }, [visible, initialStatus, initialProgress]);

  function handleStatusChange(status: MediaStatus) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    setSelectedStatus(status);
  }

  function handleConfirm() {
    onConfirm(selectedStatus, progress);
    onClose();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/70 px-5">
        <View className="w-full max-w-[480px] gap-5 rounded-2xl border border-border bg-surface p-5">
          {/* Kopfbereich */}
          <View className="flex-row items-start justify-between">
            <View className="flex-1 gap-1 pr-3">
              <Text className="text-lg font-bold text-text">
                Status festlegen
              </Text>

              <Text className="text-sm text-text-secondary">{title}</Text>
            </View>

            <Pressable onPress={onClose} className="p-1">
              <AppIcon name="close" color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Statusauswahl */}
          <MediaStatusSelector
            value={selectedStatus}
            onChange={handleStatusChange}
          />

          {/* Fortschritt wird nur bei "Schaue ich" angezeigt */}
          {showProgress && selectedStatus === "watching" && (
            <MediaProgressEditor
              progress={progress}
              totalEpisodes={totalEpisodes}
              onChange={setProgress}
            />
          )}

          {/* Aktionen */}
          <View className="flex-row gap-3">
            <Pressable
              onPress={onClose}
              className="flex-1 items-center justify-center rounded-lg border border-border p-3"
            >
              <Text className="font-semibold text-text">Abbrechen</Text>
            </Pressable>

            <Pressable
              onPress={handleConfirm}
              className="flex-1 items-center justify-center rounded-lg bg-primary p-3"
            >
              <Text className="font-semibold text-white">Bestätigen</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
