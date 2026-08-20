import { configureStore } from '@reduxjs/toolkit';
import tasksReducer from './tasksSlice';
import { isRemoteNewer, runSync } from './syncEngine';

jest.mock('@/db/realm', () => ({
  openRealmForUser: jest.fn(),
}));
jest.mock('@/api/firebase/firestore', () => ({
  pushTaskToFirestore: jest.fn(() => Promise.resolve()),
  fetchRemoteTasksForUser: jest.fn(() => Promise.resolve([])),
}));
jest.mock('@/notifications/reminders', () => ({
  syncReminderForTask: jest.fn(() => Promise.resolve()),
}));

import { openRealmForUser } from '@/db/realm';

function createFakeRealm() {
  const records = new Map<string, { id: string; isSynced: boolean }>();
  return {
    write: (fn: () => void) => fn(),
    create: (_model: unknown, data: { id: string; isSynced: boolean }) => records.set(data.id, { ...data }),
    objectForPrimaryKey: (_model: unknown, id: string) => records.get(id) ?? null,
    objects: () => ({ filtered: () => Array.from(records.values()).filter(r => !r.isSynced) }),
  };
}

function buildStore() {
  return configureStore({
    reducer: {
      tasks: tasksReducer,
      auth: () => ({ status: 'authenticated' as const, user: { uid: 'user-1', email: null, displayName: null }, error: null }),
      settings: () => ({ remindersEnabled: true }),
    },
  });
}

describe('runSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Regression test: useSyncEngine's NetInfo listener fires with the
  // current connectivity state as soon as it's registered, which can beat
  // useTasksSession's openRealmForUser(uid) call (real file I/O) to this
  // point. runSync used to call the synchronous getOpenRealm() and bail
  // out completely - not even dispatching syncStarted - if the realm
  // hadn't finished opening yet, making the very first sync after every
  // app launch fail silently. It must await the realm instead of hoping
  // it's already there.
  it('still completes a sync even if the realm has not finished opening yet when dispatched', async () => {
    let resolveRealm!: (realm: unknown) => void;
    (openRealmForUser as jest.Mock).mockReturnValue(new Promise(resolve => (resolveRealm = resolve)));

    const store = buildStore();
    const syncPromise = store.dispatch(runSync('user-1') as never);

    // The realm "finishes opening" only after dispatch has already run -
    // simulating the race instead of assuming it never happens.
    resolveRealm(createFakeRealm());
    await syncPromise;

    expect(store.getState().tasks.syncing).toBe(false);
    expect(store.getState().tasks.syncError).toBeNull();
  });
});

describe('isRemoteNewer (sync conflict resolution)', () => {
  it('a remote record with no local copy always wins', () => {
    expect(isRemoteNewer({ updatedAt: 100 }, undefined)).toBe(true);
    expect(isRemoteNewer({ updatedAt: 100 }, null)).toBe(true);
  });

  it('a strictly newer remote record wins', () => {
    expect(isRemoteNewer({ updatedAt: 200 }, { updatedAt: 100 })).toBe(true);
  });

  it('an equally-recent or older remote record loses (local wins, or is already in sync)', () => {
    expect(isRemoteNewer({ updatedAt: 100 }, { updatedAt: 100 })).toBe(false);
    expect(isRemoteNewer({ updatedAt: 50 }, { updatedAt: 100 })).toBe(false);
  });
});
