import { Text, View } from "react-native";

import AppIcon from "@/components/ui/AppIcon";
import { colors } from "@/theme";
import type { ToastData } from "./toast.types";

interface ToastProps {
  toast: ToastData;
}

export default function Toast({ toast }: ToastProps) {
  const icon =
    toast.type === "success"
      ? "check"
      : toast.type === "error"
        ? "close"
        : "info";

  const iconColor =
    toast.type === "success"
      ? colors.success
      : toast.type === "error"
        ? colors.error
        : colors.primary;

  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-border bg-surface p-4">
      <AppIcon name={icon} size={20} color={iconColor} />

      <Text className="flex-1 font-medium text-text">{toast.message}</Text>
    </View>
  );
}
