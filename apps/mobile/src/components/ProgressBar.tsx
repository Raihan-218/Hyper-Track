import { View, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useAppColors } from "../theme/ThemeProvider";
import { radius } from "../theme/tokens";

export function ProgressBar({ value, max = 100, style, testID }: { value: number; max?: number; style?: StyleProp<ViewStyle>; testID?: string }) {
  const colors = useAppColors();
  const percentage = max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0;
  return (
    <View testID={testID} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max, now: Math.max(0, Math.min(max, value)) }} style={[styles.track, { backgroundColor: colors.border }, style]}>
      <View style={[styles.fill, { width: `${percentage}%`, backgroundColor: colors.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { height: 8, borderRadius: radius.pill, overflow: "hidden" }, fill: { height: "100%", borderRadius: radius.pill } });
