import Realm from 'realm';
import { Subtask, TaskRecord } from './schemas/Task';

// A single shared config for now. Once auth lands in Phase 2 this moves to a
// per-user realm (partitioned by ownerId) so signing out can cleanly close
// and discard the previous user's local database.
export const realmConfig: Realm.Configuration = {
  schema: [TaskRecord, Subtask],
  schemaVersion: 1,
};

let realmInstance: Realm | null = null;

export async function getRealm(): Promise<Realm> {
  if (realmInstance && !realmInstance.isClosed) {
    return realmInstance;
  }
  realmInstance = await Realm.open(realmConfig);
  return realmInstance;
}

export function closeRealm(): void {
  if (realmInstance && !realmInstance.isClosed) {
    realmInstance.close();
  }
  realmInstance = null;
}
