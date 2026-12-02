import type { BackupCounts, BackupV1 } from "./types";

const TABLE_FIELDS = {
  profile: ["id", "name", "xp", "level", "createdAt"],
  projects: ["id", "name", "description", "color", "status", "createdAt", "updatedAt"],
  tasks: ["id", "title", "notes", "priority", "status", "dueDate", "reminderAt", "projectId", "completedAt", "createdAt", "updatedAt"],
  habits: ["id", "name", "description", "color", "icon", "daysOfWeek", "reminderTime", "archived", "createdAt", "updatedAt"],
  habit_logs: ["habitId", "date", "createdAt"],
  goals: ["id", "title", "description", "targetDate", "status", "projectId", "completedAt", "createdAt", "updatedAt"],
  milestones: ["id", "goalId", "title", "done", "completedAt", "position"],
  xp_events: ["id", "type", "refId", "amount", "label", "date", "createdAt"]
} as const;

const DATA_TABLES = ["projects", "tasks", "habits", "habit_logs", "goals", "milestones", "xp_events"] as const;
type DataTable = (typeof DATA_TABLES)[number];
type RecordValue = Record<string, unknown>;

function fail(path: string, reason: string): never {
  throw new Error(`Backup ${path} ${reason}.`);
}

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(value: RecordValue, expected: readonly string[], path: string): void {
  const missing = expected.filter((key) => !Object.prototype.hasOwnProperty.call(value, key));
  const unexpected = Object.keys(value).filter((key) => !expected.includes(key));
  if (missing.length) fail(path, `is missing ${missing.join(", ")}`);
  if (unexpected.length) fail(path, `contains unsupported field(s): ${unexpected.join(", ")}`);
}

function stringField(value: unknown, path: string, allowEmpty = false): string {
  if (typeof value !== "string" || (!allowEmpty && value.trim().length === 0)) fail(path, "must be a non-empty string");
  return value;
}

function nullableString(value: unknown, path: string): string | null {
  if (value === null) return null;
  return stringField(value, path, true);
}

function integerField(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) fail(path, "must be a safe integer");
  return value;
}

function localDateField(value: unknown, path: string): string {
  const text = stringField(value, path);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) fail(path, "must be a local YYYY-MM-DD date");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) fail(path, "is not a valid calendar date");
  return text;
}

function objectArray(value: unknown, path: string): RecordValue[] {
  if (!Array.isArray(value)) fail(path, "must be an array");
  return value.map((item, index) => {
    if (!isRecord(item)) fail(`${path}[${index}]`, "must be an object");
    return item;
  });
}

function validateRows(table: DataTable, value: unknown): RecordValue[] {
  const rows = objectArray(value, `data.${table}`);
  const identifiers = new Set<string>();
  const compoundIdentifiers = new Set<string>();

  rows.forEach((row, index) => {
    const path = `data.${table}[${index}]`;
    exactKeys(row, TABLE_FIELDS[table], path);
    if ("id" in row) {
      const id = stringField(row.id, `${path}.id`);
      if (identifiers.has(id)) fail(`${path}.id`, "is duplicated");
      identifiers.add(id);
    }

    switch (table) {
      case "projects":
        stringField(row.name, `${path}.name`);
        stringField(row.description, `${path}.description`, true);
        stringField(row.color, `${path}.color`);
        stringField(row.status, `${path}.status`);
        stringField(row.createdAt, `${path}.createdAt`);
        stringField(row.updatedAt, `${path}.updatedAt`);
        break;
      case "tasks":
        stringField(row.title, `${path}.title`);
        stringField(row.notes, `${path}.notes`, true);
        stringField(row.priority, `${path}.priority`);
        stringField(row.status, `${path}.status`);
        nullableString(row.dueDate, `${path}.dueDate`);
        nullableString(row.reminderAt, `${path}.reminderAt`);
        nullableString(row.projectId, `${path}.projectId`);
        nullableString(row.completedAt, `${path}.completedAt`);
        stringField(row.createdAt, `${path}.createdAt`);
        stringField(row.updatedAt, `${path}.updatedAt`);
        break;
      case "habits": {
        stringField(row.name, `${path}.name`);
        stringField(row.description, `${path}.description`, true);
        stringField(row.color, `${path}.color`);
        stringField(row.icon, `${path}.icon`);
        const daysText = stringField(row.daysOfWeek, `${path}.daysOfWeek`);
        let days: unknown;
        try { days = JSON.parse(daysText) as unknown; } catch { fail(`${path}.daysOfWeek`, "must contain a JSON weekday array"); }
        if (!Array.isArray(days) || days.some((day) => typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6) || new Set(days).size !== days.length) {
          fail(`${path}.daysOfWeek`, "must contain unique weekday numbers from 0 to 6");
        }
        nullableString(row.reminderTime, `${path}.reminderTime`);
        if (row.archived !== 0 && row.archived !== 1) fail(`${path}.archived`, "must be 0 or 1");
        stringField(row.createdAt, `${path}.createdAt`);
        stringField(row.updatedAt, `${path}.updatedAt`);
        break;
      }
      case "habit_logs": {
        const habitId = stringField(row.habitId, `${path}.habitId`);
        const date = localDateField(row.date, `${path}.date`);
        const key = `${habitId}\u0000${date}`;
        if (compoundIdentifiers.has(key)) fail(path, "duplicates a habit/date completion record");
        compoundIdentifiers.add(key);
        stringField(row.createdAt, `${path}.createdAt`);
        break;
      }
      case "goals":
        stringField(row.title, `${path}.title`);
        stringField(row.description, `${path}.description`, true);
        nullableString(row.targetDate, `${path}.targetDate`);
        stringField(row.status, `${path}.status`);
        nullableString(row.projectId, `${path}.projectId`);
        nullableString(row.completedAt, `${path}.completedAt`);
        stringField(row.createdAt, `${path}.createdAt`);
        stringField(row.updatedAt, `${path}.updatedAt`);
        break;
      case "milestones":
        stringField(row.goalId, `${path}.goalId`);
        stringField(row.title, `${path}.title`);
        if (row.done !== 0 && row.done !== 1) fail(`${path}.done`, "must be 0 or 1");
        nullableString(row.completedAt, `${path}.completedAt`);
        integerField(row.position, `${path}.position`);
        break;
      case "xp_events": {
        const type = stringField(row.type, `${path}.type`);
        const refId = stringField(row.refId, `${path}.refId`);
        const key = `${type}\u0000${refId}`;
        if (compoundIdentifiers.has(key)) fail(path, "duplicates an XP event type/reference pair");
        compoundIdentifiers.add(key);
        integerField(row.amount, `${path}.amount`);
        stringField(row.label, `${path}.label`, true);
        localDateField(row.date, `${path}.date`);
        stringField(row.createdAt, `${path}.createdAt`);
        break;
      }
    }
  });
  return rows;
}

export function getBackupCounts(backup: Pick<BackupV1, "data">): BackupCounts {
  return {
    profile: backup.data.profile.length,
    projects: backup.data.projects.length,
    tasks: backup.data.tasks.length,
    habits: backup.data.habits.length,
    habit_logs: backup.data.habit_logs.length,
    goals: backup.data.goals.length,
    milestones: backup.data.milestones.length,
    xp_events: backup.data.xp_events.length
  };
}

/** Fully validate a version-1 document before any database write is started. */
export function validateBackup(value: unknown): BackupV1 {
  if (!isRecord(value)) fail("document", "must be a JSON object");
  exactKeys(value, ["format", "version", "exportedAt", "data"], "document");
  if (value.format !== "hyper-track-backup") fail("format", "is not a Hyper Track backup");
  if (value.version !== 1) fail("version", "is unsupported; this app can restore version 1 backups");
  const exportedAt = stringField(value.exportedAt, "exportedAt");
  if (!isRecord(value.data)) fail("data", "must be an object");
  exactKeys(value.data, ["profile", ...DATA_TABLES], "data");

  const profileRows = objectArray(value.data.profile, "data.profile");
  if (profileRows.length !== 1) fail("data.profile", "must contain exactly one profile");
  const profile = profileRows[0];
  exactKeys(profile, TABLE_FIELDS.profile, "data.profile[0]");
  if (profile.id !== 1) fail("data.profile[0].id", "must be 1");
  stringField(profile.name, "data.profile[0].name", true);
  if (integerField(profile.xp, "data.profile[0].xp") < 0) fail("data.profile[0].xp", "cannot be negative");
  if (integerField(profile.level, "data.profile[0].level") < 1) fail("data.profile[0].level", "must be at least 1");
  stringField(profile.createdAt, "data.profile[0].createdAt");

  const data = {} as BackupV1["data"];
  for (const table of DATA_TABLES) data[table] = validateRows(table, value.data[table]) as never;
  data.profile = profileRows as unknown as BackupV1["data"]["profile"];

  const projectIds = new Set(data.projects.map((row) => row.id));
  const habitIds = new Set(data.habits.map((row) => row.id));
  const goalIds = new Set(data.goals.map((row) => row.id));
  data.tasks.forEach((row, index) => {
    if (row.projectId !== null && !projectIds.has(row.projectId)) fail(`data.tasks[${index}].projectId`, "does not refer to a project in this backup");
  });
  data.goals.forEach((row, index) => {
    if (row.projectId !== null && !projectIds.has(row.projectId)) fail(`data.goals[${index}].projectId`, "does not refer to a project in this backup");
  });
  data.habit_logs.forEach((row, index) => {
    if (!habitIds.has(row.habitId)) fail(`data.habit_logs[${index}].habitId`, "does not refer to a habit in this backup");
  });
  data.milestones.forEach((row, index) => {
    if (!goalIds.has(row.goalId)) fail(`data.milestones[${index}].goalId`, "does not refer to a goal in this backup");
  });

  return { format: "hyper-track-backup", version: 1, exportedAt, data };
}

export function parseBackupJson(text: string): BackupV1 {
  let value: unknown;
  try { value = JSON.parse(text) as unknown; } catch { throw new Error("This file is not valid JSON."); }
  return validateBackup(value);
}
