import type { PropsWithChildren, ReactNode } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppColors } from "../theme/ThemeProvider";
import { spacing } from "../theme/tokens";

type Props = PropsWithChildren<{ header?: ReactNode; footer?: ReactNode; overlay?: ReactNode; contentStyle?: ViewStyle; scroll?: boolean; scrollProps?: ScrollViewProps }>;

export function ScreenFrame({ children, header, footer, overlay, contentStyle, scroll = true, scrollProps }: Props) {
  const colors = useAppColors();
  const content = <View style={[styles.content, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={["top", "left", "right"]}>
      {header}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll} {...scrollProps}>{content}</ScrollView> : content}
      {footer}
      {overlay ? <View pointerEvents="box-none" style={styles.overlay}>{overlay}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1 }, scroll: { flexGrow: 1 }, content: { width: "100%", maxWidth: 1120, alignSelf: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.lg, gap: spacing.lg }, overlay: { ...StyleSheet.absoluteFill } });
