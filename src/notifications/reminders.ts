import notifee, { AndroidImportance, AuthorizationStatus, TriggerType, type TimestampTrigger } from '@notifee/react-native';
import type { Task } from '@/features/tasks/tasksSlice';

const CHANNEL_ID = 'task-reminders';
// Matches the copy on the Profile screen's "Due-date reminders" toggle.
const REMINDER_LEAD_MS = 30 * 60 * 1000;

function notificationId(taskId: string): string {
  return `task-reminder-${taskId}`;
}

async function ensureChannel(): Promise<void> {
  await notifee.createChannel({ id: CHANNEL_ID, name: 'Task reminders', importance: AndroidImportance.DEFAULT });
}

async function ensurePermission(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  await notifee.cancelTriggerNotification(notificationId(taskId));
}

async function scheduleTaskReminder(task: Task): Promise<void> {
  const triggerAt = task.dueAt - REMINDER_LEAD_MS;
  if (triggerAt <= Date.now()) return; // don't schedule reminders that would already be due

  const granted = await ensurePermission();
  if (!granted) return;
  await ensureChannel();

  const trigger: TimestampTrigger = { type: TriggerType.TIMESTAMP, timestamp: triggerAt };
  await notifee.createTriggerNotification(
    {
      id: notificationId(task.id),
      title: task.title,
      body: `Due ${task.dueLabel}`,
      android: { channelId: CHANNEL_ID, pressAction: { id: 'default' } },
    },
    trigger,
  );
}

// Single entry point CRUD thunks and the sync engine both call after any
// write that could affect a task's reminder - cancels if the reminder no
// longer makes sense (done, deleted, reminders turned off) or otherwise
// (re)schedules, replacing whatever was previously set for this task id.
export async function syncReminderForTask(task: Task, remindersEnabled: boolean): Promise<void> {
  if (!remindersEnabled || task.done || task.isDeleted) {
    await cancelTaskReminder(task.id);
    return;
  }
  await scheduleTaskReminder(task);
}
