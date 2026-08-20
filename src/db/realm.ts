import Realm from 'realm';
import { Subtask, TaskRecord } from './schemas/Task';

const schema = [TaskRecord, Subtask];
// Bumped for the Phase 5 addition of TaskRecord.dueAt - additive, so Realm
// migrates existing local files automatically without a custom migration fn.
const schemaVersion = 2;

let realmInstance: Realm | null = null;
let currentUid: string | null = null;

// One Realm file per signed-in user (path keyed by uid) so signing out and
// back in as someone else on the same device never mixes task data -
// there's no cross-account filtering to get wrong because there's nothing
// to filter.
export async function openRealmForUser(uid: string): Promise<Realm> {
  if (realmInstance && !realmInstance.isClosed && currentUid === uid) {
    return realmInstance;
  }
  closeRealm();
  realmInstance = await Realm.open({ schema, schemaVersion, path: `${uid}.realm` });
  currentUid = uid;
  return realmInstance;
}

export function getOpenRealm(): Realm | null {
  return realmInstance && !realmInstance.isClosed ? realmInstance : null;
}

export function closeRealm(): void {
  if (realmInstance && !realmInstance.isClosed) {
    realmInstance.close();
  }
  realmInstance = null;
  currentUid = null;
}
