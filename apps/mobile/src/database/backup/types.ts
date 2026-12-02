import type { GoalRecord, HabitLogRecord, HabitRecord, MilestoneRecord, ProfileRecord, ProjectRecord, TaskRecord, XpEventRecord } from "../types";

export type BackupDataV1 = {
  profile: ProfileRecord[];
  projects: ProjectRecord[];
  tasks: TaskRecord[];
  habits: HabitRecord[];
  habit_logs: HabitLogRecord[];
  goals: GoalRecord[];
  milestones: MilestoneRecord[];
  xp_events: XpEventRecord[];
};

export type BackupV1 = {
  format: "hyper-track-backup";
  version: 1;
  /** Informational only. The reference APK emits this in the device's locale. */
  exportedAt: string;
  data: BackupDataV1;
};

export type BackupCounts = Record<keyof BackupDataV1, number>;
