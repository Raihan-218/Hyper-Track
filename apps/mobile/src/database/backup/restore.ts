import type { SQLiteDatabase } from "expo-sqlite";
import type { BackupV1 } from "./types";
import { validateBackup } from "./validation";

type SqlValue = string | number | null;

async function insertRows(database: SQLiteDatabase, sql: string, values: SqlValue[][]): Promise<void> {
  for (const row of values) await database.runAsync(sql, ...row);
}

export async function restoreBackup(database: SQLiteDatabase, untrustedBackup: unknown): Promise<BackupV1> {
  const backup = validateBackup(untrustedBackup);
  const { data } = backup;

  await database.withExclusiveTransactionAsync(async (transaction) => {
    // storage contains local preferences and is not part of the reference APK's JSON contract.
    await transaction.execAsync("DELETE FROM xp_events; DELETE FROM milestones; DELETE FROM goals; DELETE FROM habit_logs; DELETE FROM habits; DELETE FROM tasks; DELETE FROM projects; DELETE FROM profile;");

    await insertRows(transaction, "INSERT INTO profile (id, name, xp, level, createdAt) VALUES (?, ?, ?, ?, ?)", data.profile.map((r) => [r.id, r.name, r.xp, r.level, r.createdAt]));
    await insertRows(transaction, "INSERT INTO projects (id, name, description, color, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)", data.projects.map((r) => [r.id, r.name, r.description, r.color, r.status, r.createdAt, r.updatedAt]));
    await insertRows(transaction, "INSERT INTO tasks (id, title, notes, priority, status, dueDate, reminderAt, projectId, completedAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", data.tasks.map((r) => [r.id, r.title, r.notes, r.priority, r.status, r.dueDate, r.reminderAt, r.projectId, r.completedAt, r.createdAt, r.updatedAt]));
    await insertRows(transaction, "INSERT INTO habits (id, name, description, color, icon, daysOfWeek, reminderTime, archived, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", data.habits.map((r) => [r.id, r.name, r.description, r.color, r.icon, r.daysOfWeek, r.reminderTime, r.archived, r.createdAt, r.updatedAt]));
    await insertRows(transaction, "INSERT INTO habit_logs (habitId, date, createdAt) VALUES (?, ?, ?)", data.habit_logs.map((r) => [r.habitId, r.date, r.createdAt]));
    await insertRows(transaction, "INSERT INTO goals (id, title, description, targetDate, status, projectId, completedAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", data.goals.map((r) => [r.id, r.title, r.description, r.targetDate, r.status, r.projectId, r.completedAt, r.createdAt, r.updatedAt]));
    await insertRows(transaction, "INSERT INTO milestones (id, goalId, title, done, completedAt, position) VALUES (?, ?, ?, ?, ?, ?)", data.milestones.map((r) => [r.id, r.goalId, r.title, r.done, r.completedAt, r.position]));
    await insertRows(transaction, "INSERT INTO xp_events (id, type, refId, amount, label, date, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)", data.xp_events.map((r) => [r.id, r.type, r.refId, r.amount, r.label, r.date, r.createdAt]));

    const expected = [
      ["profile", data.profile.length], ["projects", data.projects.length], ["tasks", data.tasks.length],
      ["habits", data.habits.length], ["habit_logs", data.habit_logs.length], ["goals", data.goals.length],
      ["milestones", data.milestones.length], ["xp_events", data.xp_events.length]
    ] as const;
    for (const [table, count] of expected) {
      const result = await transaction.getFirstAsync<{ count: number }>(`SELECT COUNT(*) AS count FROM ${table}`);
      if (result?.count !== count) throw new Error(`Restore verification failed for ${table}.`);
    }
  });

  return backup;
}
