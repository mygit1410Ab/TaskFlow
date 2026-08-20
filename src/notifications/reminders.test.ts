import notifee from '@notifee/react-native';
import { cancelTaskReminder, syncReminderForTask } from './reminders';
import type { Task } from '@/features/tasks/tasksSlice';

const mockNotifee = notifee as jest.Mocked<typeof notifee>;

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    ownerId: 'user-1',
    title: 'Ship it',
    note: '',
    priority: 'High',
    dueLabel: 'Today · 5:00 PM',
    dueAt: Date.now() + 60 * 60 * 1000, // an hour from now
    done: false,
    subs: [],
    isSynced: true,
    isDeleted: false,
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('syncReminderForTask', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('cancels rather than schedules when reminders are turned off', async () => {
    await syncReminderForTask(buildTask(), false);

    expect(mockNotifee.cancelTriggerNotification).toHaveBeenCalledWith('task-reminder-task-1');
    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
  });

  it('cancels rather than schedules a completed task', async () => {
    await syncReminderForTask(buildTask({ done: true }), true);

    expect(mockNotifee.cancelTriggerNotification).toHaveBeenCalledWith('task-reminder-task-1');
    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
  });

  it('cancels rather than schedules a deleted task', async () => {
    await syncReminderForTask(buildTask({ isDeleted: true }), true);

    expect(mockNotifee.cancelTriggerNotification).toHaveBeenCalledWith('task-reminder-task-1');
    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
  });

  it('schedules a trigger notification at dueAt for an active, enabled, future task', async () => {
    const task = buildTask();

    await syncReminderForTask(task, true);

    expect(mockNotifee.requestPermission).toHaveBeenCalled();
    expect(mockNotifee.createChannel).toHaveBeenCalled();
    expect(mockNotifee.createTriggerNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'task-reminder-task-1',
        title: task.title,
        // A generated silhouette icon, not the full-color app icon - Android
        // forces status-bar icons to a white silhouette regardless, so the
        // app icon alone renders as an unrecognizable blob.
        android: expect.objectContaining({ smallIcon: 'ic_notification' }),
      }),
      expect.objectContaining({
        timestamp: task.dueAt,
        // AlarmManager, not Notifee's default WorkManager - WorkManager
        // work can be deferred or dropped once the app process is killed.
        alarmManager: expect.objectContaining({ type: expect.anything() }),
      }),
    );
    expect(mockNotifee.cancelTriggerNotification).not.toHaveBeenCalled();
  });

  it('does not schedule a reminder that would already be due', async () => {
    const task = buildTask({ dueAt: Date.now() - 1000 });

    await syncReminderForTask(task, true);

    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
  });

  it('does not schedule when permission is denied', async () => {
    mockNotifee.requestPermission.mockResolvedValueOnce({ authorizationStatus: 0 } as never);

    await syncReminderForTask(buildTask(), true);

    expect(mockNotifee.createTriggerNotification).not.toHaveBeenCalled();
  });
});

describe('cancelTaskReminder', () => {
  it('cancels by the same id syncReminderForTask uses', async () => {
    await cancelTaskReminder('task-42');

    expect(mockNotifee.cancelTriggerNotification).toHaveBeenCalledWith('task-reminder-task-42');
  });
});
