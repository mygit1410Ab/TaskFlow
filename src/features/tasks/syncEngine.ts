import { TaskRecord } from '@/db/schemas/Task';
import { getOpenRealm } from '@/db/realm';
import { fetchRemoteTasksForUser, pushTaskToFirestore } from '@/api/firebase/firestore';
import { syncReminderForTask } from '@/notifications/reminders';
import { syncStarted, syncFinished, syncFailed, taskSyncedLocal, tasksMergedLocal, toTask, type AppThunk, type Task } from './tasksSlice';

// Last-write-wins conflict rule, pulled out as a pure function so it's
// directly unit-testable without a Realm/Firestore round trip - a remote
// record only wins if there's no local copy yet, or it's strictly newer.
export function isRemoteNewer(remote: Pick<Task, 'updatedAt'>, local: Pick<Task, 'updatedAt'> | undefined | null): boolean {
  return !local || remote.updatedAt > local.updatedAt;
}

// Push-then-pull, both keyed by the same last-write-wins rule on updatedAt:
// local pending writes go up first so they aren't clobbered by whatever the
// server currently has, then remote changes newer than what's on-device get
// merged in. A more careful app would do field-level merge instead of a
// whole-record overwrite - see INTERVIEW_PREP.md for the tradeoff.
export function runSync(uid: string): AppThunk<Promise<void>> {
  return async (dispatch, getState) => {
    const realm = getOpenRealm();
    if (!realm) return;

    dispatch(syncStarted());
    try {
      const pendingIds = Array.from(
        realm.objects(TaskRecord).filtered('ownerId == $0 AND isSynced == false', uid),
      ).map(record => record.id);

      for (const id of pendingIds) {
        const record = realm.objectForPrimaryKey(TaskRecord, id);
        if (!record) continue;
        await pushTaskToFirestore(toTask(record));
        realm.write(() => {
          record.isSynced = true;
        });
        dispatch(taskSyncedLocal(id));
      }

      const remoteTasks = await fetchRemoteTasksForUser(uid);
      const merged: Task[] = [];
      realm.write(() => {
        for (const remote of remoteTasks) {
          const local = realm.objectForPrimaryKey(TaskRecord, remote.id);
          if (isRemoteNewer(remote, local)) {
            realm.create(TaskRecord, remote, true);
            merged.push(remote);
          }
        }
      });
      if (merged.length) {
        dispatch(tasksMergedLocal(merged));
        const remindersEnabled = getState().settings.remindersEnabled;
        for (const task of merged) {
          await syncReminderForTask(task, remindersEnabled);
        }
      }

      dispatch(syncFinished());
    } catch (err) {
      dispatch(syncFailed(err instanceof Error ? err.message : 'Sync failed'));
    }
  };
}
