export const colors = {
  light: {
    background: "#FFFBEB",
    surface: "#FFFFFF",
    surfaceMuted: "#FEF3C7",
    surfaceEmphasis: "#FFF1CC",
    focusBorder: "#E9D18C",
    focusTrack: "#E7D6AD",
    selected: "#FDE8B0",
    text: "#292524",
    textMuted: "#78716C",
    border: "#E7E5E4",
    accent: "#F5A000",
    accentPressed: "#DB8F00",
    onAccent: "#29200B",
    success: "#15803D",
    warning: "#B45309",
    danger: "#B91C1C",
    overlay: "rgba(28, 25, 23, 0.42)"
  },
  dark: {
    background: "#19191B",
    surface: "#262629",
    surfaceMuted: "#202023",
    surfaceEmphasis: "#392B10",
    focusBorder: "#5D4619",
    focusTrack: "#57451F",
    selected: "#514017",
    text: "#F5F5F5",
    textMuted: "#A09FA5",
    border: "#414146",
    accent: "#FFA500",
    accentPressed: "#E69500",
    onAccent: "#29200B",
    success: "#4ADE80",
    warning: "#FBBF24",
    danger: "#F87171",
    overlay: "rgba(0, 0, 0, 0.58)"
  }
} as const;

export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 40 } as const;
export const typography = {
  pageTitle: { fontSize: 32, lineHeight: 38, fontWeight: "700" as const },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: "600" as const },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" as const },
  secondary: { fontSize: 14, lineHeight: 20, fontWeight: "400" as const },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600" as const },
  metric: { fontSize: 32, lineHeight: 38, fontWeight: "700" as const }
} as const;
export const radius = { control: 12, panel: 22, dialog: 20, pill: 999 } as const;
export const motion = { pressMs: 100, transitionMs: 180, progressMs: 420 } as const;

// Warm colors are taken from the APK app config; remaining values are provisional
// semantic tokens until checked against reference screenshots.
