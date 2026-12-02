import type { PropsWithChildren } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useAppColors } from "../theme/ThemeProvider";
import { radius, spacing } from "../theme/tokens";

export function Panel({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const colors = useAppColors();
  return <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
}

const styles = StyleSheet.create({ panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 22, padding: spacing.md, gap: spacing.sm } });
