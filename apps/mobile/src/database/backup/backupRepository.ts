import { getDatabase } from "../connection";
import type { BackupV1 } from "./types";
import type { GoalRecord, HabitLogRecord, HabitRecord, MilestoneRecord, ProfileRecord, ProjectRecord, TaskRecord, XpEventRecord } from "../types";
import { validateBackup } from "./validation";

export async function createBackup(): Promise<BackupV1> {
  const database = await getDatabase();
  let data: BackupV1["data"] | undefined;

  await database.withExclusiveTransactionAsync(async (transaction) => {
    data = {
      profile: await transaction.getAllAsync<ProfileRecord>("SELECT id, name, xp, level, createdAt FROM profile ORDER BY id"),
      projects: await transaction.getAllAsync<ProjectRecord>("SELECT id, name, description, color, status, createdAt, updatedAt FROM projects ORDER BY createdAt"),
      tasks: await transaction.getAllAsync<TaskRecord>("SELECT id, title, notes, priority, status, dueDate, reminderAt, projectId, completedAt, createdAt, updatedAt FROM tasks ORDER BY createdAt"),
      habits: await transaction.getAllAsync<HabitRecord>("SELECT id, name, description, color, icon, daysOfWeek, reminderTime, archived, createdAt, updatedAt FROM habits ORDER BY createdAt"),
      habit_logs: await transaction.getAllAsync<HabitLogRecord>("SELECT habitId, date, createdAt FROM habit_logs ORDER BY date, habitId"),
      goals: await transaction.getAllAsync<GoalRecord>("SELECT id, title, description, targetDate, status, projectId, completedAt, createdAt, updatedAt FROM goals ORDER BY createdAt"),
      milestones: await transaction.getAllAsync<MilestoneRecord>("SELECT id, goalId, title, done, completedAt, position FROM milestones ORDER BY goalId, position"),
      xp_events: await transaction.getAllAsync<XpEventRecord>("SELECT id, type, refId, amount, label, date, createdAt FROM xp_events ORDER BY date, createdAt")
    };
  });

  if (!data || data.profile.length !== 1) throw new Error("The local profile is missing or invalid, so a backup cannot be created.");
  return validateBackup({ format: "hyper-track-backup", version: 1, exportedAt: new Date().toLocaleString(), data });
}
