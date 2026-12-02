import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getDatabase } from "../../database/connection";
import { getStorageValue, setStorageValue } from "../../database/repositories/storageRepository";
import type { HabitRecord, TaskRecord } from "../../database/types";
import { habitReminderTime, habitReminderWeekdays, taskReminderDate } from "./reminderRules";

const REMINDERS_KEY = "remindersEnabled";
const OWNED_KEY = "hyperTrackReminder";
const CHANNEL_ID = "productivity-reminders";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function areRemindersEnabled(): Promise<boolean> {
  return (await getStorageValue(REMINDERS_KEY)) === "true";
}

export async function getReminderPermission() {
  return Notifications.getPermissionsAsync();
}

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Task and habit reminders",
      importance: Notifications.AndroidImportance.DEFAULT
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function cancelOwnedNotifications() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled
    .filter((request) => (request.content.data as Record<string, unknown> | undefined)?.[OWNED_KEY] === true)
    .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)));
}

async function reconcileReminders() {
  const enabled = await areRemindersEnabled();
  const permission = await Notifications.getPermissionsAsync();
  if (!enabled || !permission.granted) {
    await cancelOwnedNotifications();
    return;
  }

  const database = await getDatabase();
  const [tasks, habits, scheduled] = await Promise.all([
    database.getAllAsync<TaskRecord>("SELECT * FROM tasks WHERE status != 'done'"),
    database.getAllAsync<HabitRecord>("SELECT * FROM habits WHERE archived = 0"),
    Notifications.getAllScheduledNotificationsAsync()
  ]);

  const desired = new Map<string, {
    title: string;
    body: string;
    trigger: Notifications.SchedulableNotificationTriggerInput;
  }>();
  const now = Date.now();
  for (const task of tasks) {
    const date = taskReminderDate(task);
    if (date && date.getTime() > now) {
      desired.set(`task:${task.id}`, {
        title: "Task reminder",
        body: task.title,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID }
      });
    }
  }
  for (const habit of habits) {
    const time = habitReminderTime(habit);
    if (!time) continue;
    for (const day of habitReminderWeekdays(habit)) {
      desired.set(`habit:${habit.id}:${day}`, {
        title: "Habit check-in",
        body: habit.name,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: day + 1,
          hour: time.hour,
          minute: time.minute,
          channelId: CHANNEL_ID
        }
      });
    }
  }

  const owned = scheduled.filter((request) => (request.content.data as Record<string, unknown> | undefined)?.[OWNED_KEY] === true);
  const existingByKey = new Map(owned.map((request) => {
    const data = request.content.data as Record<string, unknown>;
    return [String(data.key), { request, signature: String(data.signature ?? "")}];
  }));
  for (const [key, existing] of existingByKey) {
    const item = desired.get(key);
    const signature = item ? JSON.stringify([item.title, item.body, item.trigger]) : "";
    if (!item || existing.signature !== signature) {
      await Notifications.cancelScheduledNotificationAsync(existing.request.identifier);
      existingByKey.delete(key);
    }
  }
  for (const [key, item] of desired) {
    if (existingByKey.has(key)) continue;
    const signature = JSON.stringify([item.title, item.body, item.trigger]);
    await Notifications.scheduleNotificationAsync({
      content: { title: item.title, body: item.body, data: { [OWNED_KEY]: true, key, signature } },
      trigger: item.trigger
    });
  }
}

let syncQueue: Promise<void> = Promise.resolve();
export function syncReminders(): Promise<void> {
  syncQueue = syncQueue.then(reconcileReminders, reconcileReminders);
  return syncQueue;
}

export async function setRemindersEnabled(enabled: boolean): Promise<boolean> {
  if (enabled && !(await requestReminderPermission())) return false;
  await setStorageValue(REMINDERS_KEY, enabled ? "true" : "false");
  await syncReminders();
  return true;
}

export async function cancelAllAppReminders(): Promise<void> {
  await cancelOwnedNotifications();
}
