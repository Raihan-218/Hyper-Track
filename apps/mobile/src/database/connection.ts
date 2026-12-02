import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { applyMigrations, CURRENT_SCHEMA_VERSION, DATABASE_NAME, validateCurrentSchema } from "./schema";

let databasePromise: Promise<SQLiteDatabase> | undefined;

async function initializeDatabase(): Promise<SQLiteDatabase> {
  let database: SQLiteDatabase | undefined;
  try {
    database = await openDatabaseAsync(DATABASE_NAME);
    await database.execAsync("PRAGMA journal_mode = WAL");

    const versionRow = await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    const currentVersion = versionRow?.user_version ?? 0;
    if (currentVersion > CURRENT_SCHEMA_VERSION) {
      throw new Error(`This database uses schema version ${currentVersion}, which this app cannot safely open.`);
    }

    await applyMigrations(database, currentVersion);
    await validateCurrentSchema(database);

    // This is deliberately insert-only: reopening the app or restoring a backup must not
    // overwrite a profile that already exists.
    await database.runAsync(
      "INSERT OR IGNORE INTO profile (id, name, xp, level, createdAt) VALUES (1, '', 0, 1, ?)",
      new Date().toLocaleString()
    );
    return database;
  } catch (error) {
    if (database) await database.closeAsync().catch(() => undefined);
    throw error;
  }
}

/** Shared, retryable connection. Initialization failures never create a replacement database. */
export function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = initializeDatabase().catch((error: unknown) => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}
