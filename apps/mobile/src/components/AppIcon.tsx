import { StyleSheet, View } from "react-native";
import { useAppColors } from "../theme/ThemeProvider";

export type IconName = "today" | "tasks" | "habits" | "calendar" | "more" | "plus" | "back" | "search" | "folder" | "goal" | "chart" | "trophy" | "settings" | "download" | "restore" | "trash" | "check";

export function AppIcon({ name, color, size = 24 }: { name: IconName; color?: string; size?: number }) {
  const colors = useAppColors();
  const stroke = color ?? colors.textMuted;
  const box = { width: size, height: size };

  if (name === "today") return <View style={[styles.centered, box]}>
    <View style={[styles.sunCore, { width: size * 0.42, height: size * 0.42, borderColor: stroke, borderRadius: size }]} />
    {[0, 45, 90, 135].map((angle) => <View key={angle} style={[styles.sunRay, { backgroundColor: stroke, transform: [{ rotate: `${angle}deg` }] }]} />)}
  </View>;
  if (name === "tasks" || name === "check") return <CheckIcon size={size} color={stroke} />;
  if (name === "calendar") return <View style={[styles.calendar, { width: size * 0.82, height: size * 0.78, borderColor: stroke, marginTop: size * 0.08 }]}>
    <View style={[styles.calendarTop, { backgroundColor: stroke, top: size * 0.2 }]} />
    <View style={[styles.calendarRing, { backgroundColor: stroke, left: size * 0.2 }]} />
    <View style={[styles.calendarRing, { backgroundColor: stroke, right: size * 0.2 }]} />
  </View>;
  if (name === "more") return <View style={[styles.grid, { width: size * 0.8, height: size * 0.8 }]}>{[0, 1, 2, 3].map((cell) => <View key={cell} style={[styles.gridCell, { borderColor: stroke }]} />)}</View>;
  if (name === "habits") return <View style={[styles.centered, box]}><View style={[styles.flame, { width: size * 0.52, height: size * 0.68, borderColor: stroke }]}><View style={[styles.flameCore, { backgroundColor: stroke }]} /></View></View>;
  if (name === "plus") return <View style={[styles.centered, box]}><View style={[styles.plusLine, { width: size * 0.68, backgroundColor: stroke }]} /><View style={[styles.plusLine, styles.rotated, { width: size * 0.68, backgroundColor: stroke }]} /></View>;
  if (name === "back") return <View style={[styles.centered, box]}><View style={[styles.arrowLine, { width: size * 0.72, backgroundColor: stroke }]} /><View style={[styles.arrowHeadTop, { borderColor: stroke }]} /><View style={[styles.arrowHeadBottom, { borderColor: stroke }]} /></View>;
  if (name === "search") return <View style={[styles.centered, box]}><View style={[styles.searchLens, { width: size * 0.58, height: size * 0.58, borderColor: stroke }]} /><View style={[styles.searchHandle, { backgroundColor: stroke }]} /></View>;
  if (name === "folder") return <View style={[styles.folder, { width: size * 0.84, height: size * 0.62, borderColor: stroke }]}><View style={[styles.folderTab, { backgroundColor: stroke }]} /></View>;
  if (name === "goal") return <View style={[styles.centered, box]}><View style={[styles.flagPole, { backgroundColor: stroke }]} /><View style={[styles.flag, { borderTopColor: stroke, borderBottomColor: stroke }]} /></View>;
  if (name === "chart") return <View style={[styles.chart, { width: size * 0.76, height: size * 0.72, borderColor: stroke }]}>{[0.36, 0.58, 0.86].map((height, index) => <View key={index} style={[styles.chartBar, { height: `${height * 100}%`, backgroundColor: stroke }]} />)}</View>;
  if (name === "trophy") return <View style={[styles.centered, box]}><View style={[styles.cup, { width: size * 0.48, height: size * 0.44, borderColor: stroke }]} /><View style={[styles.cupHandleLeft, { borderColor: stroke }]} /><View style={[styles.cupHandleRight, { borderColor: stroke }]} /><View style={[styles.cupStem, { backgroundColor: stroke }]} /><View style={[styles.cupBase, { backgroundColor: stroke }]} /></View>;
  if (name === "download") return <View style={[styles.centered, box]}><View style={[styles.downloadStem, { backgroundColor: stroke }]} /><View style={[styles.downloadHeadLeft, { borderColor: stroke }]} /><View style={[styles.downloadHeadRight, { borderColor: stroke }]} /><View style={[styles.downloadTray, { borderColor: stroke }]} /></View>;
  if (name === "restore") return <View style={[styles.centered, box]}><View style={[styles.restoreArrow, { borderColor: stroke }]} /><View style={[styles.restoreHead, { borderColor: stroke }]} /><View style={[styles.restoreBase, { borderColor: stroke }]} /></View>;
  if (name === "trash") return <View style={[styles.centered, box]}><View style={[styles.trashLid, { backgroundColor: stroke }]} /><View style={[styles.trashCan, { borderColor: stroke }]} /><View style={[styles.trashHandle, { backgroundColor: stroke }]} /></View>;
  return <View style={[styles.centered, box]}><View style={[styles.gear, { width: size * 0.7, height: size * 0.7, borderColor: stroke }]}><View style={[styles.gearCore, { borderColor: stroke }]} /></View>{[0, 45, 90, 135].map((angle) => <View key={angle} style={[styles.gearTooth, { backgroundColor: stroke, transform: [{ rotate: `${angle}deg` }] }]} />)}</View>;
}

function CheckIcon({ size, color }: { size: number; color: string }) {
  return <View style={[styles.checkCircle, { width: size - 2, height: size - 2, borderColor: color }]}>
    <View style={[styles.checkShort, { backgroundColor: color, width: size * 0.2, left: size * 0.19, top: size * 0.5 }]} />
    <View style={[styles.checkLong, { backgroundColor: color, width: size * 0.4, left: size * 0.35, top: size * 0.42 }]} />
  </View>;
}

const styles = StyleSheet.create({
  centered: { alignItems: "center", justifyContent: "center" },
  sunCore: { borderWidth: 1.7 },
  sunRay: { width: 2, height: 5, position: "absolute", top: 0, borderRadius: 2 },
  checkCircle: { borderWidth: 1.7, borderRadius: 99, alignItems: "center", justifyContent: "center" },
  checkShort: { position: "absolute", height: 1.8, borderRadius: 2, transform: [{ rotate: "45deg" }] },
  checkLong: { position: "absolute", height: 1.8, borderRadius: 2, transform: [{ rotate: "-48deg" }] },
  calendar: { borderWidth: 1.7, borderRadius: 4, alignSelf: "center" },
  calendarTop: { position: "absolute", left: 0, right: 0, height: 1.6 },
  calendarRing: { position: "absolute", top: -4, width: 2, height: 7, borderRadius: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignContent: "space-between" },
  gridCell: { width: "44%", height: "44%", borderWidth: 1.6, borderRadius: 3 },
  flame: { borderWidth: 1.7, borderTopLeftRadius: 12, borderTopRightRadius: 4, borderBottomLeftRadius: 9, borderBottomRightRadius: 6, transform: [{ rotate: "38deg" }], alignItems: "center", justifyContent: "flex-end", paddingBottom: 4 },
  flameCore: { width: 5, height: 8, borderTopLeftRadius: 8, borderTopRightRadius: 2, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  plusLine: { position: "absolute", height: 1.7, borderRadius: 2 },
  rotated: { transform: [{ rotate: "90deg" }] },
  arrowLine: { height: 1.8, position: "absolute", left: "17%", top: "50%" },
  arrowHeadTop: { width: 11, height: 11, borderLeftWidth: 1.8, borderTopWidth: 1.8, position: "absolute", left: "18%", top: "25%", transform: [{ rotate: "-45deg" }] },
  arrowHeadBottom: { width: 11, height: 11, borderLeftWidth: 1.8, borderBottomWidth: 1.8, position: "absolute", left: "18%", bottom: "25%", transform: [{ rotate: "45deg" }] },
  searchLens: { borderWidth: 1.8, borderRadius: 99, position: "absolute", left: "12%", top: "10%" },
  searchHandle: { width: 8, height: 1.8, position: "absolute", right: "10%", bottom: "17%", transform: [{ rotate: "45deg" }] },
  folder: { borderWidth: 1.7, borderRadius: 4, alignSelf: "center", marginTop: 4 },
  folderTab: { width: "38%", height: 3, position: "absolute", left: 1, top: -4, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  flagPole: { width: 1.8, height: "72%", position: "absolute", left: "25%", bottom: "10%" },
  flag: { width: "48%", height: "34%", position: "absolute", left: "29%", top: "16%", borderTopWidth: 1.7, borderBottomWidth: 1.7 },
  chart: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", borderLeftWidth: 1.5, borderBottomWidth: 1.5, alignSelf: "center" },
  chartBar: { width: 3, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  cup: { position: "absolute", top: "12%", borderWidth: 1.6, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  cupHandleLeft: { position: "absolute", width: 5, height: 8, left: "18%", top: "15%", borderWidth: 1.5, borderRightWidth: 0, borderTopLeftRadius: 5, borderBottomLeftRadius: 5 },
  cupHandleRight: { position: "absolute", width: 5, height: 8, right: "18%", top: "15%", borderWidth: 1.5, borderLeftWidth: 0, borderTopRightRadius: 5, borderBottomRightRadius: 5 },
  cupStem: { position: "absolute", width: 2, height: 5, top: "56%" },
  cupBase: { position: "absolute", width: 11, height: 2, borderRadius: 2, top: "76%" },
  downloadStem: { width: 1.8, height: 12, position: "absolute", top: 3 },
  downloadHeadLeft: { width: 8, height: 8, borderLeftWidth: 1.8, borderBottomWidth: 1.8, position: "absolute", top: 9, transform: [{ rotate: "-45deg" }] },
  downloadHeadRight: { width: 8, height: 8, borderRightWidth: 1.8, borderBottomWidth: 1.8, position: "absolute", top: 9, transform: [{ rotate: "45deg" }] },
  downloadTray: { width: 18, height: 6, borderWidth: 1.6, borderTopWidth: 0, position: "absolute", bottom: 2, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  restoreArrow: { width: 17, height: 17, borderWidth: 1.6, borderRightColor: "transparent", borderBottomColor: "transparent", borderRadius: 99, transform: [{ rotate: "-45deg" }] },
  restoreHead: { width: 7, height: 7, borderLeftWidth: 1.6, borderTopWidth: 1.6, position: "absolute", left: 3, top: 1, transform: [{ rotate: "-45deg" }] },
  restoreBase: { width: 16, height: 2, borderWidth: 1.5, position: "absolute", bottom: 4 },
  trashLid: { width: 17, height: 1.8, position: "absolute", top: "20%" },
  trashCan: { width: 13, height: 15, borderWidth: 1.6, borderTopWidth: 0, position: "absolute", top: "30%", borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  trashHandle: { width: 6, height: 1.8, position: "absolute", top: "12%" },
  gear: { borderWidth: 1.8, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  gearCore: { width: "38%", height: "38%", borderWidth: 1.5, borderRadius: 99 },
  gearTooth: { width: 2, height: 5, position: "absolute", top: 0, borderRadius: 1 }
});
