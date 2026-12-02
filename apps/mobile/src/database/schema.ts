import type { SQLiteDatabase } from "expo-sqlite";

export const DATABASE_NAME = "hypertrack.db";
export const CURRENT_SCHEMA_VERSION = 1;

/** Initial schema recovered from the supplied APK. Keep column names and indexes stable. */
export const INITIAL_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  dueDate TEXT,
  reminderAt TEXT,
  projectId TEXT,
  completedAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  daysOfWeek TEXT NOT NULL,
  reminderTime TEXT,
  archived INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS habit_logs (
  habitId TEXT NOT NULL,
  date TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  PRIMARY KEY (habitId, date)
);
CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  targetDate TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  projectId TEXT,
  completedAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY,
  goalId TEXT NOT NULL,
  title TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  completedAt TEXT,
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS xp_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  refId TEXT NOT NULL,
  amount INTEGER NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  UNIQUE (type, refId)
);
CREATE TABLE IF NOT EXISTS storage (key TEXT PRIMARY KEY NOT NULL, value TEXT);
CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks (status, dueDate);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks (projectId);
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks (completedAt);
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs (date);
CREATE INDEX IF NOT EXISTS idx_milestones_goal ON milestones (goalId, position);
CREATE INDEX IF NOT EXISTS idx_xp_events_date ON xp_events (date);
`;

export type Migration = { version: number; sql: string };

export const migrations: readonly Migration[] = [
  { version: 1, sql: INITIAL_SCHEMA_SQL }
];

const REQUIRED_COLUMNS: Readonly<Record<string, readonly string[]>> = {
  profile: ["id", "name", "xp", "level", "createdAt"],
  projects: ["id", "name", "description", "color", "status", "createdAt", "updatedAt"],
  tasks: ["id", "title", "notes", "priority", "status", "dueDate", "reminderAt", "projectId", "completedAt", "createdAt", "updatedAt"],
  habits: ["id", "name", "description", "color", "icon", "daysOfWeek", "reminderTime", "archived", "createdAt", "updatedAt"],
  habit_logs: ["habitId", "date", "createdAt"],
  goals: ["id", "title", "description", "targetDate", "status", "projectId", "completedAt", "createdAt", "updatedAt"],
  milestones: ["id", "goalId", "title", "done", "completedAt", "position"],
  xp_events: ["id", "type", "refId", "amount", "label", "date", "createdAt"],
  storage: ["key", "value"]
};

export async function applyMigrations(database: SQLiteDatabase, fromVersion: number) {
  let version = fromVersion;
  for (const migration of migrations) {
    if (migration.version <= version) continue;
    await database.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(migration.sql);
      await transaction.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    version = migration.version;
  }
}

export async function validateCurrentSchema(database: SQLiteDatabase): Promise<void> {
  for (const [table, expectedColumns] of Object.entries(REQUIRED_COLUMNS)) {
    const rows = await database.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    const present = new Set(rows.map((row) => row.name));
    const missing = expectedColumns.filter((column) => !present.has(column));
    if (missing.length > 0) throw new Error(`Local database table ${table} is missing required columns: ${missing.join(", ")}.`);
  }
}
