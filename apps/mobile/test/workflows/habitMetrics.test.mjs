import test from "node:test";
import assert from "node:assert/strict";
import { getHabitStreak } from "../../src/features/workflows/habitMetrics.ts";

const habit = (days) => ({ id: "h", name: "read", description: "", color: "#000", icon: "📚", daysOfWeek: JSON.stringify(days), reminderTime: null, archived: 0, createdAt: "", updatedAt: "" });
const log = (date) => ({ habitId: "h", date, createdAt: "" });

test("counts current and longest streak across scheduled weekdays", () => {
  const result = getHabitStreak(habit([1, 2, 3, 4, 5]), [log("2026-11-30"), log("2026-12-01")], new Date(2026, 11, 2, 12));
  assert.deepEqual(result, { current: 2, longest: 2 });
});

test("does not break a streak on unscheduled rest days", () => {
  const result = getHabitStreak(habit([1, 3, 5]), [log("2026-11-30"), log("2026-12-02")], new Date(2026, 11, 3, 12));
  assert.deepEqual(result, { current: 2, longest: 2 });
});

test("a missed scheduled day breaks the current run and keeps the historical best", () => {
  const result = getHabitStreak(habit([1, 2, 3, 4, 5]), [log("2026-11-27"), log("2026-11-30")], new Date(2026, 11, 2, 12));
  assert.deepEqual(result, { current: 0, longest: 2 });
});

test("an unchecked scheduled today preserves the run through yesterday", () => {
  const result = getHabitStreak(habit([1, 2, 3, 4, 5]), [log("2026-12-01")], new Date(2026, 11, 2, 12));
  assert.deepEqual(result, { current: 1, longest: 1 });
});
