import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { getDatabase } from "../connection";
import { createBackup } from "./backupRepository";
import { parseBackupJson } from "./validation";
import type { BackupV1 } from "./types";
import { restoreBackup } from "./restore";

function localDateForFilename(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function exportBackupFile(): Promise<void> {
  const backup = await createBackup();
  const cacheDirectory = FileSystem.cacheDirectory;
  if (!cacheDirectory) throw new Error("A temporary folder is not available for the backup file.");
  const fileUri = `${cacheDirectory}hyper-track-backup-${localDateForFilename(new Date())}.json`;
  await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(backup, null, 2), { encoding: FileSystem.EncodingType.UTF8 });
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing files is not available on this device.");
  await Sharing.shareAsync(fileUri, { mimeType: "application/json", dialogTitle: "Save Hyper Track backup" });
}

export async function chooseBackupFile(): Promise<BackupV1 | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/json"], copyToCacheDirectory: true, multiple: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) throw new Error("No backup file was selected.");
  const text = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.UTF8 });
  return parseBackupJson(text);
}

export async function restoreSelectedBackup(backup: unknown): Promise<void> {
  const database = await getDatabase();
  await restoreBackup(database, backup);
}
