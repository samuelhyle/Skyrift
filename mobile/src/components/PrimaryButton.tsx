import React from "react";
import { ActivityIndicator, Pressable, Text, ViewStyle } from "react-native";
import { theme } from "../theme/theme";

type Variant = "primary" | "secondary" | "danger";

const VARIANT_COLORS: Record<Variant, { bg: string; disabledBg: string }> = {
  primary: { bg: theme.accent, disabledBg: "rgba(124,92,255,0.35)" },
  secondary: { bg: theme.card, disabledBg: "rgba(20,26,42,0.5)" },
  danger: { bg: theme.bad, disabledBg: "rgba(255,92,122,0.35)" },
};

export function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
  variant = "primary",
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: Variant;
  style?: ViewStyle;
}) {
  const colors = VARIANT_COLORS[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          backgroundColor: isDisabled ? colors.disabledBg : colors.bg,
          opacity: pressed ? 0.85 : 1,
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 14,
          alignItems: "center" as const,
          flexDirection: "row" as const,
          justifyContent: "center" as const,
          gap: 8,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={theme.text} size="small" /> : null}
      <Text style={{ color: theme.text, fontWeight: "800", letterSpacing: 0.3 }}>{title}</Text>
    </Pressable>
  );
}
