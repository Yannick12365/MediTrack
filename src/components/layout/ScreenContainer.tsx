import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ScreenContainerProps {
  children: ReactNode;
  safeAreaBottom?: boolean;
}

export default function ScreenContainer({
  children,
  safeAreaBottom = false,
}: ScreenContainerProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 64,
        paddingBottom: safeAreaBottom ? Math.max(insets.bottom, 16) + 32 : 32,
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View className="w-full self-center" style={{ maxWidth: 760 }}>
        {children}
      </View>
    </ScrollView>
  );
}
