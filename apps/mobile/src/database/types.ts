export type ProfileRecord = {
  id: 1;
  name: string;
  xp: number;
  level: number;
  createdAt: string;
};

export type ProjectRecord = {
  id: string;
  name: string;
  description: string;
  color: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskRecord = {
  id: string;
  title: string;
  notes: string;
  priority: string;
  status: string;
  dueDate: string | null;
  reminderAt: string | null;
  projectId: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type HabitRecord = {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  /** JSON-encoded weekday array, matching the reference database representation. */
  daysOfWeek: string;
  reminderTime: string | null;
  archived: 0 | 1;
  createdAt: string;
  updatedAt: string;
};

export type HabitLogRecord = {
  habitId: string;
  /** Local calendar date in YYYY-MM-DD form; never convert through UTC. */
  date: string;
  createdAt: string;
};

export type GoalRecord = {
  id: string;
  title: string;
  description: string;
  targetDate: string | null;
  status: string;
  projectId: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MilestoneRecord = {
  id: string;
  goalId: string;
  title: string;
  done: 0 | 1;
  completedAt: string | null;
  position: number;
};

export type XpEventRecord = {
  id: string;
  type: string;
  refId: string;
  amount: number;
  label: string;
  /** Local calendar date in YYYY-MM-DD form, matching the reference app. */
  date: string;
  createdAt: string;
};
