import test from "node:test";
import assert from "node:assert/strict";
import { habitReminderTime, habitReminderWeekdays, isValidReminderTime, taskReminderDate } from "../../src/features/reminders/reminderRules.ts";

test("accepts only valid local reminder times", () => {
  assert.equal(isValidReminderTime("08:05"), true);
  assert.equal(isValidReminderTime("24:00"), false);
  assert.equal(isValidReminderTime("8:05"), false);
});

test("combines task due date and reminder time as local wall time", () => {
  const result = taskReminderDate({ dueDate: "2026-12-02", reminderAt: "08:45" });
  assert.ok(result);
  assert.equal(result.getFullYear(), 2026);
  assert.equal(result.getMonth(), 11);
  assert.equal(result.getDate(), 2);
  assert.equal(result.getHours(), 8);
  assert.equal(result.getMinutes(), 45);
  const storedTimestamp = taskReminderDate({ dueDate: "2026-12-02", reminderAt: "2026-12-02T08:45:00" });
  assert.equal(storedTimestamp?.getHours(), 8);
  assert.equal(storedTimestamp?.getMinutes(), 45);
});

test("rejects invalid dates and safely ignores malformed habit schedules", () => {
  assert.equal(taskReminderDate({ dueDate: "2026-02-30", reminderAt: "08:45" }), null);
  assert.deepEqual(habitReminderWeekdays({ daysOfWeek: "not-json" }), []);
  assert.deepEqual(habitReminderWeekdays({ daysOfWeek: "[0,1,1,7,-1]" }), [0, 1]);
});

test("reads recurring habit reminder time only when valid", () => {
  assert.deepEqual(habitReminderTime({ reminderTime: "19:30" }), { hour: 19, minute: 30 });
  assert.equal(habitReminderTime({ reminderTime: "19:60" }), null);
});
