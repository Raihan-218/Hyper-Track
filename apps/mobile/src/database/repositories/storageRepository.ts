import { getDatabase } from "../connection";

export async function getStorageValue(key: string): Promise<string | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string | null }>("SELECT value FROM storage WHERE key = ?", key);
  return row?.value ?? null;
}

export async function setStorageValue(key: string, value: string | null): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("INSERT INTO storage (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}
