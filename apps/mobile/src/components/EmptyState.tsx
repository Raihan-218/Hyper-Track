import { View, StyleSheet } from "react-native";
import { AppText } from "./AppText";
import { spacing } from "../theme/tokens";

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <View style={styles.container}><AppText variant="sectionTitle">{title}</AppText><AppText variant="secondary" muted style={styles.detail}>{detail}</AppText></View>;
}

const styles = StyleSheet.create({ container: { minHeight: 140, padding: spacing.xl, justifyContent: "center", alignItems: "center", gap: spacing.xs }, detail: { textAlign: "center", maxWidth: 440 } });
