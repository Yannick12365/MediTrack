import "../global.css";


import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { colors } from "@/theme";
import Providers from "./providers";

export default function RootLayout() {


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
