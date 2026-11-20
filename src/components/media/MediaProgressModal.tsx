import { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";
import MediaStatusSelector, { type MediaStatus } from "./MediaStatusSelector";

interface MediaProgressModalProps {
  visible: boolean;
  title: string;
  totalEpisodes?: number | null;
  showProgress?: boolean;
  initialStatus: MediaStatus;
  initialProgress: number;
  onClose: () => void;
  onConfirm: (status: MediaStatus, progress: number) => void;
  onDelete?: () => Promise<void> | void;
}

export default function MediaProgressModal({
  visible,
  title,
  totalEpisodes,
  showProgress = false,
  initialStatus,
  initialProgress,
  onClose,
  onConfirm,
  onDelete,
}: MediaProgressModalProps) {
  const [selectedStatus, setSelectedStatus] =
    useState<MediaStatus>(initialStatus);

  const [progress, setProgress] = useState(initialProgress);

  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedStatus(initialStatus);
      setProgress(initialProgress);
      setShowDeleteConfirmation(false);
      setIsDeleting(false);
    }
  }, [visible, initialStatus, initialProgress]);

  function handleConfirm() {
    onConfirm(selectedStatus, progress);
    onClose();
  }

  function handleDelete() {
    setShowDeleteConfirmation(true);
  }

  async function confirmDelete() {
    if (!onDelete || isDeleting) {
      return;
    }

    try {
      setIsDeleting(true);
      await onDelete();
      setShowDeleteConfirmation(false);
    } catch (error) {
      console.error("Löschen fehlgeschlagen:", error);
    } finally {
      setIsDeleting(false);
    }
  }

  function changeProgress(amount: number) {
    setProgress((current) => {
      const next = current + amount;

      return Math.max(
        0,
        totalEpisodes != null ? Math.min(next, totalEpisodes) : next,
      );
    });
  }

  const percentage =
    totalEpisodes && totalEpisodes > 0
      ? Math.round((progress / totalEpisodes) * 100)
      : 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-black/70 px-5 py-6">
        <View
          className="self-center w-full max-w-md rounded-2xl border border-border bg-surface p-4"
          style={{ maxHeight: "85%" }}
        >
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="flex-1 text-lg font-bold text-text">{title}</Text>

            <Pressable onPress={onClose} hitSlop={10}>
              <AppIcon name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={{ flexShrink: 1 }}>
            <MediaStatusSelector
              value={selectedStatus}
              onChange={setSelectedStatus}
            />

            {showProgress && selectedStatus === "watching" && (
              <View className="mt-3 gap-3">
                <Text className="font-semibold text-text">Fortschritt</Text>

                <View className="flex-row items-center justify-between gap-3">
                  <Pressable
                    onPress={() => changeProgress(-1)}
                    className="h-11 w-11 items-center justify-center rounded-xl bg-surfaceSecondary"
                  >
                    <AppIcon name="minus" size={20} color={colors.text} />
                  </Pressable>

                  <Text className="text-xl font-bold text-text">
                    {progress}
                    {totalEpisodes != null ? ` / ${totalEpisodes}` : ""}
                  </Text>

                  <Pressable
                    onPress={() => changeProgress(1)}
                    className="h-11 w-11 items-center justify-center rounded-xl bg-primary"
                  >
                    <AppIcon name="plus" size={20} color={colors.white} />
                  </Pressable>
                </View>

                {totalEpisodes != null && totalEpisodes > 0 && (
                  <View className="gap-2">
                    <View className="h-2 overflow-hidden rounded-full bg-surfaceSecondary">
                      <View
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percentage}%` }}
                      />
                    </View>

                    <Text className="text-right text-sm text-textSecondary">
                      {percentage} %
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {!showDeleteConfirmation && (
            <View className="mt-4 gap-2">
              <Pressable
                onPress={handleConfirm}
                className="items-center rounded-xl bg-primary p-3"
              >
                <Text className="font-bold text-white">Bestätigen</Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                className="items-center rounded-xl border border-border p-3"
              >
                <Text className="font-semibold text-text">Abbrechen</Text>
              </Pressable>
            </View>
          )}

          {onDelete && !showDeleteConfirmation && (
            <Pressable
              onPress={handleDelete}
              style={{
                backgroundColor: "rgba(239, 68, 68, 0.18)",
                borderColor: "rgba(239, 68, 68, 0.6)",
                borderWidth: 1,
              }}
              className="mt-2 flex-row items-center justify-center gap-2 rounded-xl p-3"
            >
              <AppIcon name="close" size={18} color={colors.error} />

              <Text style={{ color: colors.error }} className="font-semibold">
                Aus Liste entfernen
              </Text>
            </Pressable>
          )}

          {onDelete && showDeleteConfirmation && (
            <View
              className="mt-4 gap-3 rounded-xl p-4"
              style={{
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderColor: "rgba(239, 68, 68, 0.55)",
                borderWidth: 1,
              }}
            >
              <View className="flex-row items-center gap-2">
                <AppIcon name="info" size={20} color={colors.error} />

                <Text
                  className="flex-1 font-bold"
                  style={{ color: colors.error }}
                >
                  Eintrag wirklich entfernen?
                </Text>
              </View>

              <Text className="text-sm" style={{ color: colors.text }}>
                „{title}“ wird dauerhaft aus deiner Liste entfernt.
              </Text>

              <View className="mt-1 flex-row gap-2">
                <Pressable
                  onPress={() => setShowDeleteConfirmation(false)}
                  disabled={isDeleting}
                  style={{
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                    borderWidth: 1,
                  }}
                  className="flex-1 items-center rounded-lg p-3"
                >
                  <Text
                    style={{ color: colors.text }}
                    className="font-semibold"
                  >
                    Abbrechen
                  </Text>
                </Pressable>

                <Pressable
                  onPress={confirmDelete}
                  disabled={isDeleting}
                  style={{
                    backgroundColor: colors.error,
                    opacity: isDeleting ? 0.6 : 1,
                  }}
                  className="flex-1 items-center rounded-lg p-3"
                >
                  <Text className="font-bold text-white">
                    {isDeleting ? "Entferne ..." : "Ja, entfernen"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
