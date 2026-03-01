import React from "react";
import { View, ViewStyle } from "react-native";
import { theme } from "../theme/theme";

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          backgroundColor: theme.card,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.07)",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
