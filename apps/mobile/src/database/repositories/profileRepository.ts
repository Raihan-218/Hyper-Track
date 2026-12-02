import { getDatabase } from "../connection";
import type { ProfileRecord } from "../types";

export async function getProfile(): Promise<ProfileRecord | null> {
  const database = await getDatabase();
  return database.getFirstAsync<ProfileRecord>("SELECT id, name, xp, level, createdAt FROM profile WHERE id = 1");
}

export async function updateProfileName(name: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("UPDATE profile SET name = ? WHERE id = 1", name.trim());
}
