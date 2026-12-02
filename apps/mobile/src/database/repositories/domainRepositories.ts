import { getDatabase } from "../connection";
import type { GoalRecord, HabitLogRecord, HabitRecord, MilestoneRecord, ProjectRecord, TaskRecord, XpEventRecord } from "../types";

export const taskRepository = {
  async listAll(): Promise<TaskRecord[]> {
    return (await getDatabase()).getAllAsync<TaskRecord>("SELECT * FROM tasks ORDER BY createdAt DESC");
  },
  async listByStatus(status: string): Promise<TaskRecord[]> {
    return (await getDatabase()).getAllAsync<TaskRecord>("SELECT * FROM tasks WHERE status = ? ORDER BY dueDate, createdAt", status);
  },
  async getById(id: string): Promise<TaskRecord | null> {
    return (await getDatabase()).getFirstAsync<TaskRecord>("SELECT * FROM tasks WHERE id = ?", id);
  }
};

export const projectRepository = {
  async listAll(): Promise<ProjectRecord[]> {
    return (await getDatabase()).getAllAsync<ProjectRecord>("SELECT * FROM projects ORDER BY updatedAt DESC");
  }
};

export const habitRepository = {
  async listAll(): Promise<HabitRecord[]> {
    return (await getDatabase()).getAllAsync<HabitRecord>("SELECT * FROM habits ORDER BY archived, createdAt");
  },
  async listLogsBetween(startDate: string, endDate: string): Promise<HabitLogRecord[]> {
    return (await getDatabase()).getAllAsync<HabitLogRecord>(
      "SELECT habitId, date, createdAt FROM habit_logs WHERE date BETWEEN ? AND ? ORDER BY date",
      startDate,
      endDate
    );
  }
};

export const goalRepository = {
  async listAll(): Promise<GoalRecord[]> {
    return (await getDatabase()).getAllAsync<GoalRecord>("SELECT * FROM goals ORDER BY targetDate, createdAt");
  },
  async listMilestones(goalId: string): Promise<MilestoneRecord[]> {
    return (await getDatabase()).getAllAsync<MilestoneRecord>("SELECT * FROM milestones WHERE goalId = ? ORDER BY position", goalId);
  }
};

export const xpEventRepository = {
  async listBetween(startDate: string, endDate: string): Promise<XpEventRecord[]> {
    return (await getDatabase()).getAllAsync<XpEventRecord>(
      "SELECT * FROM xp_events WHERE date BETWEEN ? AND ? ORDER BY date, createdAt",
      startDate,
      endDate
    );
  }
};

export async function getTaskCountsByProject(): Promise<Array<{ projectId: string | null; total: number; completed: number }>> {
  const database = await getDatabase();
  return database.getAllAsync(
    "SELECT projectId, COUNT(*) AS total, SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS completed FROM tasks GROUP BY projectId"
  );
}
