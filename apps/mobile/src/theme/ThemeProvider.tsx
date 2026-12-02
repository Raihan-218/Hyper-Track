import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { useColorScheme } from "react-native";
import { colors } from "./tokens";
import { getStorageValue, setStorageValue } from "../database/repositories/storageRepository";

export type AppColors = { [Key in keyof typeof colors.light]: string };
export type ThemeMode = "system" | "light" | "dark";

const ThemeContext = createContext<{ colors: AppColors; mode: ThemeMode; preferenceError: string | null; setMode: (mode: ThemeMode) => Promise<void> }>({ colors: colors.light, mode: "system", preferenceError: null, setMode: async () => undefined });

export function ThemeProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>("system");
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    getStorageValue("theme").then((value) => {
      if (active && (value === "system" || value === "light" || value === "dark")) setMode(value);
    }).catch((error: unknown) => {
      if (active) setPreferenceError(error instanceof Error ? error.message : "Could not load the appearance preference.");
    });
    return () => { active = false; };
  }, []);
  const persistMode = useCallback(async (nextMode: ThemeMode) => {
    await setStorageValue("theme", nextMode);
    setMode(nextMode);
    setPreferenceError(null);
  }, []);
  const isDark = mode === "dark" || (mode === "system" && scheme === "dark");
  const value = useMemo(() => ({ colors: isDark ? colors.dark : colors.light, mode, preferenceError, setMode: persistMode }), [isDark, mode, preferenceError, persistMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppColors(): AppColors {
  return useContext(ThemeContext).colors;
}

export function useAppTheme() {
  const { colors: palette, mode, preferenceError, setMode } = useContext(ThemeContext);
  return { colors: palette, mode, preferenceError, setMode, isDark: palette.background === colors.dark.background };
}
