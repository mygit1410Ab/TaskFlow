import { configureStore } from '@reduxjs/toolkit';
import tasksReducer, { filterChanged, queryChanged, subtaskToggled, taskAdded, taskDeleted, taskToggled, tasksSelectors } from './tasksSlice';

jest.mock('@/db/realm', () => ({
  getOpenRealm: jest.fn(),
  openRealmForUser: jest.fn(),
  closeRealm: jest.fn(),
}));
jest.mock('@/notifications/reminders', () => ({
  syncReminderForTask: jest.fn(() => Promise.resolve()),
  cancelTaskReminder: jest.fn(() => Promise.resolve()),
}));

import { getOpenRealm } from '@/db/realm';

interface FakeRecord {
  id: string;
  [key: string]: unknown;
}

function createFakeRealm() {
  const records = new Map<string, FakeRecord>();
  return {
    write: (fn: () => void) => fn(),
    create: (_model: unknown, data: FakeRecord) => {
      const record: FakeRecord = { ...data, subs: [...(data.subs as object[])] };
      records.set(record.id, record);
      return record;
    },
    objectForPrimaryKey: (_model: unknown, id: string) => records.get(id) ?? null,
  };
}

function buildStore() {
  return configureStore({
    reducer: {
      tasks: tasksReducer,
      auth: (state = { status: 'authenticated' as const, user: { uid: 'user-1', email: null, displayName: null }, error: null }) => state,
      settings: (state = { remindersEnabled: true }) => state,
    },
  });
}

const baseInput = { title: 'Ship it', note: '', priority: 'High' as const, dueLabel: 'Today', dueAt: Date.now() + 60_000, subs: [] };

describe('tasksSlice thunks', () => {
  let store: ReturnType<typeof buildStore>;
  let realm: ReturnType<typeof createFakeRealm>;

  beforeEach(() => {
    jest.clearAllMocks();
    realm = createFakeRealm();
    (getOpenRealm as jest.Mock).mockReturnValue(realm);
    store = buildStore();
  });

  it('taskAdded creates a task owned by the signed-in user, unsynced', async () => {
    await store.dispatch(taskAdded(baseInput) as never);

    const tasks = tasksSelectors.selectAll(store.getState());
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ title: 'Ship it', ownerId: 'user-1', done: false, isSynced: false, isDeleted: false });
  });

  it('taskToggled flips done in both Redux and the Realm record', async () => {
    await store.dispatch(taskAdded(baseInput) as never);
    const id = tasksSelectors.selectAll(store.getState())[0].id;

    await store.dispatch(taskToggled(id) as never);

    expect(tasksSelectors.selectById(store.getState(), id)?.done).toBe(true);
    expect(realm.objectForPrimaryKey(null, id)?.done).toBe(true);
  });

  it('taskDeleted removes the task from Redux but tombstones it in Realm', async () => {
    await store.dispatch(taskAdded(baseInput) as never);
    const id = tasksSelectors.selectAll(store.getState())[0].id;

    await store.dispatch(taskDeleted(id) as never);

    expect(tasksSelectors.selectAll(store.getState())).toHaveLength(0);
    expect(realm.objectForPrimaryKey(null, id)?.isDeleted).toBe(true);
  });

  it('subtaskToggled flips only the targeted subtask', async () => {
    await store.dispatch(
      taskAdded({ ...baseInput, subs: [{ title: 'a', done: false }, { title: 'b', done: false }] }) as never,
    );
    const id = tasksSelectors.selectAll(store.getState())[0].id;

    await store.dispatch(subtaskToggled({ taskId: id, index: 1 }) as never);

    const task = tasksSelectors.selectById(store.getState(), id);
    expect(task?.subs[0].done).toBe(false);
    expect(task?.subs[1].done).toBe(true);
  });

  it('filterChanged and queryChanged update UI-only state', () => {
    store.dispatch(filterChanged('Done'));
    store.dispatch(queryChanged('groceries'));

    expect(store.getState().tasks.filter).toBe('Done');
    expect(store.getState().tasks.query).toBe('groceries');
  });
});
