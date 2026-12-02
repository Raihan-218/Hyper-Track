import type { HabitLogRecord, HabitRecord } from "../../database/types";

export function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Streaks count scheduled weekdays only; an unfinished scheduled day breaks a run. */
export function getHabitStreak(habit: HabitRecord, logs: HabitLogRecord[], asOf = new Date()) {
  let schedule: number[];
  try { schedule = JSON.parse(habit.daysOfWeek) as number[]; } catch { schedule = []; }
  const scheduled = new Set(schedule);
  if (!scheduled.size) return { current: 0, longest: 0 };
  const completed = new Set(logs.filter((log) => log.habitId === habit.id).map((log) => log.date));
  const cursor = new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate(), 12);
  const todayKey = localDayKey(cursor);
  let current = 0;
  // If today's scheduled check-in is still pending, preserve the run through yesterday.
  if (scheduled.has(cursor.getDay()) && !completed.has(todayKey)) cursor.setDate(cursor.getDate() - 1);
  for (let i = 0; i < 366; i++) {
    const key = localDayKey(cursor);
    if (scheduled.has(cursor.getDay())) {
      if (!completed.has(key)) break;
      current++;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  const dates = [...completed].sort();
  if (!dates.length) return { current: 0, longest: 0 };
  const from = new Date(`${dates[0]}T12:00:00`);
  const to = new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate(), 12);
  let run = 0, longest = 0;
  for (let d = from; d <= to; d.setDate(d.getDate() + 1)) {
    if (!scheduled.has(d.getDay())) continue;
    if (completed.has(localDayKey(d))) { run++; longest = Math.max(longest, run); }
    else run = 0;
  }
  return { current, longest };
}
