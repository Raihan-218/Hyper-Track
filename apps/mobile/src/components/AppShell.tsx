import type { PropsWithChildren, ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { ScreenFrame } from "./ScreenFrame";
import { spacing } from "../theme/tokens";
import { BottomNavigation, type MainTab } from "./BottomNavigation";
import { AppIcon } from "./AppIcon";
import { useRouter } from "expo-router";
import { useAppColors } from "../theme/ThemeProvider";

type Props = PropsWithChildren<{
  title: string;
  eyebrow?: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  contentStyle?: ViewStyle;
  scroll?: boolean;
  activeTab?: MainTab;
  floatingAction?: (() => void) | "placeholder";
  back?: boolean;
}>;

export function AppShell({ title, eyebrow, subtitle, leading, trailing, contentStyle, scroll = true, activeTab, floatingAction, back = false, children }: Props) {
  const router = useRouter();
  const colors = useAppColors();
  const floatingButton = typeof floatingAction === "function"
    ? <Pressable accessibilityRole="button" accessibilityLabel="Add" onPress={floatingAction} style={({ pressed }) => [styles.fab, { backgroundColor: colors.accent, bottom: activeTab ? 96 : spacing.xl }, pressed && styles.pressed]}><AppIcon name="plus" color={colors.onAccent} size={38} /></Pressable>
    : floatingAction === "placeholder"
      ? <View accessibilityElementsHidden pointerEvents="none" style={[styles.fab, { backgroundColor: colors.accent, bottom: activeTab ? 96 : spacing.xl }]}><AppIcon name="plus" color={colors.onAccent} size={38} /></View>
      : null;
  return (
    <ScreenFrame scroll={scroll} contentStyle={contentStyle} footer={activeTab ? <BottomNavigation active={activeTab} /> : null} overlay={floatingButton} header={
      <View style={styles.header}>
        {back ? <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}><AppIcon name="back" size={30} /></Pressable> : leading}
        <View style={styles.titleGroup}>
          {eyebrow ? <AppText variant="label" muted style={styles.eyebrow}>{eyebrow}</AppText> : null}
          <AppText variant="pageTitle" accessibilityRole="header">{title}</AppText>
          {subtitle ? <AppText variant="secondary" muted>{subtitle}</AppText> : null}
        </View>
        {trailing}
      </View>
    }>
      <View style={[styles.body, contentStyle]}>{children}</View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 72, width: "100%", maxWidth: 1120, alignSelf: "center", paddingHorizontal: spacing.md, paddingTop: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.md },
  titleGroup: { flex: 1, gap: spacing.xxs },
  eyebrow: { letterSpacing: 1.1, textTransform: "uppercase" },
  back: { width: 40, height: 44, alignItems: "flex-start", justifyContent: "center" },
  body: { flex: 1, gap: spacing.lg },
  fab: { position: "absolute", width: 64, height: 64, right: spacing.xl, borderRadius: 22, alignItems: "center", justifyContent: "center", elevation: 4 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.97 }] }
});
