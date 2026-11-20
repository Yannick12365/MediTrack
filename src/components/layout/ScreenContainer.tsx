import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

interface ScreenContainerProps {
  children: ReactNode;
}

export default function ScreenContainer({ children }: ScreenContainerProps) {
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 64,
        paddingBottom: 32,
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View
        className="w-full self-center"
        style={{
          maxWidth: 760,
        }}
      >
        {children}
      </View>
    </ScrollView>
  );
}
