import notifee, { AlarmType, AndroidImportance, AuthorizationStatus, TriggerType, type TimestampTrigger } from '@notifee/react-native';
import type { Task } from '@/features/tasks/tasksSlice';

// Android notification sound lives on the channel and is immutable once
// created - "-v2" so any device that already ran the app before the custom
// sound was added gets a fresh channel instead of silently keeping the old
// (default-sound) one.
const CHANNEL_ID = 'task-reminders-v2';
// Android: android/app/src/main/res/raw/task_reminder.wav (referenced without
// extension). iOS: ios/TaskFlow/Sounds/task_reminder.wav, still needs adding
// to the Xcode project's Copy Bundle Resources, same as the bundled fonts.
const SOUND_NAME = 'task_reminder';

function notificationId(taskId: string): string {
  return `task-reminder-${taskId}`;
}

async function ensureChannel(): Promise<void> {
  await notifee.createChannel({ id: CHANNEL_ID, name: 'Task reminders', importance: AndroidImportance.DEFAULT, sound: SOUND_NAME });
}

async function ensurePermission(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  await notifee.cancelTriggerNotification(notificationId(taskId));
}

async function scheduleTaskReminder(task: Task): Promise<void> {
  if (task.dueAt <= Date.now()) return; // don't schedule reminders that would already be due

  const granted = await ensurePermission();
  if (!granted) return;
  await ensureChannel();

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: task.dueAt,
    // Notifee schedules trigger notifications on Android's WorkManager by
    // default, which is deferrable background work - it can be delayed or
    // dropped once the app process is killed, especially on OEMs with
    // aggressive task killers. AlarmManager is the OS mechanism actually
    // meant for user-visible timed alerts: it fires via a broadcast even
    // with the app process dead. ALLOW_WHILE_IDLE (not the EXACT variant)
    // also bypasses Doze deferral without needing the special
    // SCHEDULE_EXACT_ALARM permission we deliberately didn't request.
    alarmManager: { type: AlarmType.SET_AND_ALLOW_WHILE_IDLE },
  };
  await notifee.createTriggerNotification(
    {
      id: notificationId(task.id),
      title: task.title,
      body: `Due now · ${task.dueLabel}`,
      android: {
        channelId: CHANNEL_ID,
        sound: SOUND_NAME,
        // Android forces the status-bar icon to a white silhouette on the
        // alpha channel regardless of what's passed - the full-color app
        // icon renders as a blurry white blob. ic_notification is a
        // generated checkmark-only silhouette (see android/app/src/main/
        // res/drawable-*dpi/) built specifically for this.
        smallIcon: 'ic_notification',
        pressAction: { id: 'default' },
      },
      ios: { sound: `${SOUND_NAME}.wav` },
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
