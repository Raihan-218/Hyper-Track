import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { AppIcon, type IconName } from "./AppIcon";
import { useAppColors } from "../theme/ThemeProvider";
import { radius, spacing } from "../theme/tokens";

type Props = Omit<PressableProps, "style"> & { title: string; icon?: IconName; variant?: "primary" | "secondary" | "quiet"; style?: StyleProp<ViewStyle> };

export function ActionButton({ title, icon, variant = "primary", disabled, style, ...props }: Props) {
  const colors = useAppColors();
  const primary = variant === "primary";

  return (
    <Pressable
      {...props}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor:
            primary
              ? colors.accent
              : variant === "secondary"
                ? colors.surface
                : "transparent",
          borderColor:
            primary || variant === "quiet" ? "transparent" : colors.border,
          opacity: disabled ? 0.48 : pressed ? 0.76 : 1,
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {icon ? (
          <AppIcon
            name={icon}
            size={19}
            color={primary ? colors.onAccent : colors.text}
          />
        ) : null}
        <AppText
          color={primary ? colors.onAccent : colors.text}
          weight="600"
          variant="secondary"
        >
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    justifyContent: "center",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
});
