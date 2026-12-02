import type { PropsWithChildren } from "react";
import { Text as NativeText, type TextProps, type TextStyle } from "react-native";
import { useAppColors } from "../theme/ThemeProvider";
import { typography } from "../theme/tokens";

type Variant = keyof typeof typography;
type Props = PropsWithChildren<TextProps & { variant?: Variant; muted?: boolean; color?: string; weight?: TextStyle["fontWeight"] }>;

export function AppText({ variant = "body", muted = false, color, weight, style, children, ...props }: Props) {
  const colors = useAppColors();
  return <NativeText {...props} style={[typography[variant], { color: color ?? (muted ? colors.textMuted : colors.text), ...(weight ? { fontWeight: weight } : {}) }, style]}>{children}</NativeText>;
}
