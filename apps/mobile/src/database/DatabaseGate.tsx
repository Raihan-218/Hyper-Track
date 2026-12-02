import { useEffect, useState, type PropsWithChildren } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { getDatabase } from "./connection";
import { colors } from "../theme/tokens";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

export function DatabaseGate({ children }: PropsWithChildren) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    getDatabase().then(
      () => active && setState({ status: "ready" }),
      (error: unknown) => active && setState({
        status: "error",
        message: error instanceof Error ? error.message : "The local database could not be opened."
      })
    );
    return () => { active = false; };
  }, [attempt]);

  if (state.status === "ready") return children;

  return (
    <View style={styles.screen}>
      {state.status === "loading" ? <ActivityIndicator color={colors.dark.accent} /> : null}
      <Text style={styles.title}>{state.status === "loading" ? "Opening Hyper Track" : "Your data could not be opened"}</Text>
      {state.status === "error" ? <>
        <Text style={styles.message}>{state.message}</Text>
        <Pressable accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)} hitSlop={8}>
          <Text style={styles.retry}>Try again</Text>
        </Pressable>
      </> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.dark.background, alignItems: "center", justifyContent: "center", padding: 28, gap: 14 },
  title: { color: colors.dark.text, fontSize: 18, fontWeight: "600", textAlign: "center" },
  message: { color: colors.dark.textMuted, fontSize: 14, lineHeight: 20, textAlign: "center" },
  retry: { color: colors.dark.accent, fontSize: 16, fontWeight: "600", padding: 12 }
});
