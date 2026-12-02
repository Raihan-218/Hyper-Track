import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, useAppTheme } from "../src/theme/ThemeProvider";
import { DatabaseGate } from "../src/database/DatabaseGate";
import { syncReminders } from "../src/features/reminders/reminderService";
import { useEffect } from "react";

function NavigationRoot() {
  const { colors, isDark } = useAppTheme();

  useEffect(() => {
    // Reminder reconciliation runs once at startup and after restored schedules change.
    void syncReminders().catch(() => undefined);
  }, []);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return <DatabaseGate><ThemeProvider><NavigationRoot /></ThemeProvider></DatabaseGate>;
}
