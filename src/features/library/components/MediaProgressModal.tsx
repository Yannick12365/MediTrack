import { useEffect, useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import type { MediaStatus } from "@/database/types";
import { colors } from "@/theme";

interface MediaProgressModalProps {
  visible: boolean;
  title: string;
  totalEpisodes: number | null;
  initialStatus?: MediaStatus;
  initialProgress?: number;
  onClose: () => void;
  onConfirm: (status: MediaStatus, progress: number) => void;
}

const STATUS_OPTIONS: {
  value: MediaStatus;
  label: string;
}[] = [
  { value: "planned", label: "Geplant" },
  { value: "watching", label: "Schaue ich" },
  { value: "completed", label: "Abgeschlossen" },
];

export default function MediaProgressModal({
  visible,
  title,
  totalEpisodes,
  initialStatus = "planned",
  initialProgress = 0,
  onClose,
  onConfirm,
}: MediaProgressModalProps) {
  const [status, setStatus] = useState<MediaStatus>(initialStatus);
  const [progress, setProgress] = useState(initialProgress);

  useEffect(() => {
    if (visible) {
      setStatus(initialStatus);
      setProgress(initialProgress);
    }
  }, [visible, initialStatus, initialProgress]);

  const maxProgress = totalEpisodes ?? 999999;

  const updateProgress = (value: number) => {
    const safeValue = Math.max(0, Math.min(maxProgress, value));

    setProgress(safeValue);
  };

  const percentage =
    totalEpisodes && totalEpisodes > 0
      ? Math.min(100, Math.round((progress / totalEpisodes) * 100))
      : 0;

  const handleConfirm = () => {
    onConfirm(status, progress);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <Text style={styles.heading}>In meine Liste</Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {title}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={10}
            >
              <AppIcon name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>Status auswählen</Text>

          <View style={styles.statusContainer}>
            {STATUS_OPTIONS.map((option) => {
              const selected = status === option.value;

              return (
                <Pressable
                  key={option.value}
                  onPress={() => setStatus(option.value)}
                  style={[
                    styles.statusOption,
                    selected && styles.statusOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      selected && styles.statusTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {status === "watching" && (
            <View style={styles.progressSection}>
              <Text style={styles.sectionLabel}>Dein Fortschritt</Text>

              <View style={styles.progressNumbers}>
                <View style={styles.progressInputContainer}>
                  <Pressable
                    onPress={() => updateProgress(progress - 1)}
                    style={styles.progressButton}
                  >
                    <AppIcon name="minus" size={20} color={colors.text} />
                  </Pressable>

                  <TextInput
                    value={String(progress)}
                    onChangeText={(value) => {
                      const digits = value.replace(/[^0-9]/g, "");
                      updateProgress(digits === "" ? 0 : Number(digits));
                    }}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    style={styles.progressInput}
                  />

                  <Pressable
                    onPress={() => updateProgress(progress + 1)}
                    style={styles.progressButton}
                  >
                    <AppIcon name="plus" size={20} color={colors.text} />
                  </Pressable>
                </View>

                <Text style={styles.totalEpisodes}>
                  / {totalEpisodes ?? "?"} Folgen
                </Text>
              </View>

              <View style={styles.progressInfo}>
                <Text style={styles.progressLabel}>Fortschritt</Text>
                <Text style={styles.percentage}>{percentage} %</Text>
              </View>

              <View style={styles.progressBarBackground}>
                <View
                  style={[styles.progressBar, { width: `${percentage}%` }]}
                />
              </View>
            </View>
          )}

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Abbrechen</Text>
            </Pressable>

            <Pressable onPress={handleConfirm} style={styles.confirmButton}>
              <Text style={styles.confirmText}>Bestätigen</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = {
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center" as const,
    alignItems: "center" as const,
    padding: 20,
  },
  modal: {
    width: "100%" as const,
    maxWidth: 460,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "flex-start" as const,
    marginBottom: 26,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 12,
  },
  heading: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "700" as const,
    marginBottom: 5,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  closeButton: {
    padding: 5,
  },
  sectionLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600" as const,
    marginBottom: 12,
  },
  statusContainer: {
    gap: 9,
  },
  statusOption: {
    paddingVertical: 13,
    paddingHorizontal: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary,
  },
  statusOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryDark,
  },
  statusText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "500" as const,
    textAlign: "center" as const,
  },
  statusTextSelected: {
    color: colors.white,
    fontWeight: "700" as const,
  },
  progressSection: {
    marginTop: 25,
  },
  progressNumbers: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },
  progressInputContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressButton: {
    padding: 12,
  },
  progressInput: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700" as const,
    minWidth: 48,
    textAlign: "center" as const,
    padding: 5,
  },
  totalEpisodes: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  progressInfo: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    marginTop: 20,
    marginBottom: 9,
  },
  progressLabel: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  percentage: {
    color: colors.primaryLight,
    fontSize: 14,
    fontWeight: "700" as const,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: 10,
    overflow: "hidden" as const,
  },
  progressBar: {
    height: "100%" as const,
    backgroundColor: colors.primary,
    borderRadius: 10,
  },
  actions: {
    flexDirection: "row" as const,
    gap: 10,
    marginTop: 30,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center" as const,
  },
  cancelText: {
    color: colors.textSecondary,
    fontWeight: "600" as const,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center" as const,
  },
  confirmText: {
    color: colors.white,
    fontWeight: "700" as const,
  },
};
