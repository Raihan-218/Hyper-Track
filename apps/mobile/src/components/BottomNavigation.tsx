import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { AppIcon, type IconName } from "./AppIcon";
import { AppText } from "./AppText";
import { useAppColors } from "../theme/ThemeProvider";
import { radius, spacing } from "../theme/tokens";

export type MainTab = "today" | "tasks" | "habits" | "calendar" | "more";
const items: Array<{ key: MainTab; label: string; icon: IconName; path: string }> = [
  { key: "today", label: "Today", icon: "today", path: "/(tabs)" },
  { key: "tasks", label: "Tasks", icon: "tasks", path: "/(tabs)/tasks" },
  { key: "habits", label: "Habits", icon: "habits", path: "/(tabs)/habits" },
  { key: "calendar", label: "Calendar", icon: "calendar", path: "/(tabs)/calendar" },
  { key: "more", label: "More", icon: "more", path: "/(tabs)/more" }
];

export function BottomNavigation({ active }: { active: MainTab }) {
  const colors = useAppColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border, marginBottom: Math.max(insets.bottom, spacing.xs) }]}>
      {items.map((item) => {
        const selected = item.key === active;
        return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={item.label} onPress={() => router.replace(item.path as never)} style={styles.tab}>
          <View style={[styles.iconWrap, { backgroundColor: selected ? colors.selected : "transparent" }]}><AppIcon name={item.icon} color={selected ? colors.accent : colors.textMuted} size={23} /></View>
          <AppText variant="label" color={selected ? colors.text : colors.textMuted}>{item.label}</AppText>
        </Pressable>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({ bar: { minHeight: 78, marginHorizontal: spacing.md, marginBottom: spacing.xs, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.xs, paddingVertical: spacing.xs, flexDirection: "row", alignItems: "center", justifyContent: "space-around" }, tab: { flex: 1, minWidth: 0, minHeight: 62, alignItems: "center", justifyContent: "center", gap: 2 }, iconWrap: { width: 48, height: 32, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" } });
