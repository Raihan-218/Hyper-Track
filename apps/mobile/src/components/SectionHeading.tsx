import { View, StyleSheet, type ViewStyle } from "react-native";
import type { ReactNode } from "react";
import { AppText } from "./AppText";
import { spacing } from "../theme/tokens";

export function SectionHeading({ title, detail, action, style }: { title: string; detail?: string; action?: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}><View style={styles.copy}><AppText variant="sectionTitle">{title}</AppText>{detail ? <AppText variant="secondary" muted>{detail}</AppText> : null}</View>{action}</View>;
}

const styles = StyleSheet.create({ row: { minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }, copy: { flex: 1, gap: spacing.xxs } });
