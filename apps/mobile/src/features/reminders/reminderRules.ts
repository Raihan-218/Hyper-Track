import type { HabitRecord, TaskRecord } from "../../database/types";

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isValidReminderTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

/** Reminder timestamps are stored as device-local wall time, never UTC. */
export function taskReminderDate(task: Pick<TaskRecord, "dueDate" | "reminderAt">): Date | null {
  if (!task.dueDate || !task.reminderAt) return null;
  const time = task.reminderAt.match(/(?:^|T)(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/)?.[1];
  if (!time || !isValidReminderTime(time)) return null;
  const [year, month, day] = task.dueDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  const [hour, minute] = time.split(":").map(Number);
  const result = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (result.getFullYear() !== year || result.getMonth() !== month - 1 || result.getDate() !== day) return null;
  return result;
}

export function habitReminderTime(habit: Pick<HabitRecord, "reminderTime">): { hour: number; minute: number } | null {
  if (!habit.reminderTime || !isValidReminderTime(habit.reminderTime)) return null;
  const [hour, minute] = habit.reminderTime.split(":").map(Number);
  return { hour, minute };
}

export function habitReminderWeekdays(habit: Pick<HabitRecord, "daysOfWeek">): number[] {
  try {
    const days: unknown = JSON.parse(habit.daysOfWeek);
    return Array.isArray(days) ? [...new Set(days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6))] : [];
  } catch {
    return [];
  }
}
