import "../global.css";

import { useEffect } from "react";
import { Platform } from "react-native";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { colors } from "@/theme";
import { hasBackgroundImportNotificationPermission } from "@/features/anime/services/backgroundImportPermissions";
import { processFranchiseImportQueue } from "@/features/anime/services/franchiseImportQueueWorker";
import Providers from "./providers";

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== "android") return;

    let cancelled = false;
    const resumePendingImports = async () => {
      try {
        const permissionGranted =
          await hasBackgroundImportNotificationPermission();
        if (!permissionGranted || cancelled) return;
        await processFranchiseImportQueue();
      } catch (error) {
        console.warn("Offene Franchise-Importe konnten beim App-Start nicht fortgesetzt werden:", error);
      }
    };

    void resumePendingImports();
    return () => { cancelled = true; };
  }, []);

  return (
    <Providers>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      />
    </Providers>
  );
}
