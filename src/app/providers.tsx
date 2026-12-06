import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { QueryClientProvider } from "@tanstack/react-query";

import { ToastProvider } from "@/components/ui/toast/ToastProvider";
import { getDatabase } from "@/database/database";
import { hasBackgroundImportNotificationPermission } from "@/features/anime/services/backgroundImportPermissions";
import { processFranchiseImportQueue } from "@/features/anime/services/franchiseImportQueueWorker";
import { Platform } from "react-native";
import { queryClient } from "@/lib/queryClient";
import { colors } from "@/theme";

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  useEffect(() => {
    async function initialize() {
      try {
        await getDatabase();
        setDatabaseReady(true);

        if (Platform.OS === "android") {
          const permissionGranted =
            await hasBackgroundImportNotificationPermission();
          if (permissionGranted) {
            await processFranchiseImportQueue();
          }
        }
      } catch (error) {
        console.error("Datenbank konnte nicht initialisiert werden:", error);
        setDatabaseError("Die Datenbank konnte nicht gestartet werden.");
      }
    }

    initialize();
  }, []);

  if (databaseError) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="text-center text-error">{databaseError}</Text>
      </View>
    );
  }

  if (!databaseReady) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="mt-3 text-text-secondary">
          MediTrack wird vorbereitet ...
        </Text>
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
