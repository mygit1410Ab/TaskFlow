import { createEntityAdapter, createSlice, PayloadAction, type EntityState, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit';
import { TaskRecord } from '@/db/schemas/Task';
import { closeRealm, getOpenRealm, openRealmForUser } from '@/db/realm';
import { cancelTaskReminder, syncReminderForTask } from '@/notifications/reminders';

export type Priority = 'High' | 'Medium' | 'Low';

export interface Subtask {
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  ownerId: string;
  title: string;
  note: string;
  priority: Priority;
  dueLabel: string;
  // Epoch ms the task is due - drives reminder scheduling (src/notifications/reminders.ts).
  // dueLabel stays a display string separately since the Add screen only offers a few
  // preset due options rather than a full date/time picker (see README).
  dueAt: number;
  done: boolean;
  subs: Subtask[];
  // Offline-sync bookkeeping (see src/db/schemas/Task.ts for the Realm-side twin) -
  // populated once Phase 4 wires the Realm <-> Firestore sync engine.
  isSynced: boolean;
  isDeleted: boolean;
  updatedAt: number;
}

const tasksAdapter = createEntityAdapter<Task>();

export type TasksState = EntityState<Task, string> & {
  filter: 'All' | 'Active' | 'Done';
  query: string;
  online: boolean;
  syncing: boolean;
  syncError: string | null;
};

const initialState: TasksState = tasksAdapter.getInitialState({
  filter: 'Active' as const,
  query: '',
  online: true,
  syncing: false,
  syncError: null,
});

// Minimal slice of RootState this file (and syncEngine.ts) actually needs,
// to avoid a circular import with src/store/index.ts (which imports this
// slice's reducer).
type ThunkState = { auth: { user: { uid: string } | null }; settings: { remindersEnabled: boolean } };
export type AppThunk<R = void> = ThunkAction<R, ThunkState, unknown, UnknownAction>;

export function toTask(record: TaskRecord): Task {
  return {
    id: record.id,
    ownerId: record.ownerId,
    title: record.title,
    note: record.note,
    priority: record.priority,
    dueLabel: record.dueLabel,
    dueAt: record.dueAt,
    done: record.done,
    subs: Array.from(record.subs).map(s => ({ title: s.title, done: s.done })),
    isSynced: record.isSynced,
    isDeleted: record.isDeleted,
    updatedAt: record.updatedAt,
  };
}

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    filterChanged(state, action: PayloadAction<TasksState['filter']>) {
      state.filter = action.payload;
    },
    queryChanged(state, action: PayloadAction<string>) {
      state.query = action.payload;
    },
    tasksLoaded(state, action: PayloadAction<Task[]>) {
      tasksAdapter.setAll(state, action.payload);
    },
    taskAddedLocal(state, action: PayloadAction<Task>) {
      tasksAdapter.addOne(state, action.payload);
    },
    taskToggledLocal(state, action: PayloadAction<string>) {
      const task = state.entities[action.payload];
      if (task) task.done = !task.done;
    },
    taskDeletedLocal(state, action: PayloadAction<string>) {
      tasksAdapter.removeOne(state, action.payload);
    },
    subtaskToggledLocal(state, action: PayloadAction<{ taskId: string; index: number }>) {
      const task = state.entities[action.payload.taskId];
      const sub = task?.subs[action.payload.index];
      if (sub) sub.done = !sub.done;
    },
    taskSyncedLocal(state, action: PayloadAction<string>) {
      const task = state.entities[action.payload];
      if (task) task.isSynced = true;
    },
    tasksMergedLocal(state, action: PayloadAction<Task[]>) {
      for (const task of action.payload) {
        if (task.isDeleted) {
          tasksAdapter.removeOne(state, task.id);
        } else {
          tasksAdapter.upsertOne(state, task);
        }
      }
    },
    connectivityChanged(state, action: PayloadAction<boolean>) {
      state.online = action.payload;
    },
    syncStarted(state) {
      state.syncing = true;
      state.syncError = null;
    },
    syncFinished(state) {
      state.syncing = false;
    },
    syncFailed(state, action: PayloadAction<string>) {
      state.syncing = false;
      state.syncError = action.payload;
    },
  },
});

const { tasksLoaded, taskAddedLocal, taskToggledLocal, taskDeletedLocal, subtaskToggledLocal } = tasksSlice.actions;
export const {
  filterChanged,
  queryChanged,
  taskSyncedLocal,
  tasksMergedLocal,
  connectivityChanged,
  syncStarted,
  syncFinished,
  syncFailed,
} = tasksSlice.actions;
export const tasksSelectors = tasksAdapter.getSelectors<{ tasks: TasksState }>(state => state.tasks);
export default tasksSlice.reducer;

// --- Realm-backed thunks -----------------------------------------------
// Same names/call shapes the screens already dispatch
// (dispatch(taskToggled(id)), dispatch(taskAdded({...})), ...) - only the
// bodies changed from Phase 1's plain client-state reducers to actually
// read/write Realm first, so no screen needed to change for this.

export function loadTasksForUser(uid: string): AppThunk<Promise<void>> {
  return async dispatch => {
    const realm = await openRealmForUser(uid);
    const records = realm.objects(TaskRecord).filtered('ownerId == $0 AND isDeleted == false', uid).sorted('updatedAt', true);
    dispatch(tasksLoaded(Array.from(records).map(toTask)));
  };
}

export function tasksSessionEnded(): AppThunk {
  return dispatch => {
    closeRealm();
    dispatch(tasksLoaded([]));
  };
}

export function taskAdded(input: { title: string; note: string; priority: Priority; dueLabel: string; dueAt: number; subs: Subtask[] }): AppThunk<Promise<void>> {
  return async (dispatch, getState) => {
    const realm = getOpenRealm();
    const ownerId = getState().auth.user?.uid;
    if (!realm || !ownerId) return;

    const task: Task = {
      id: String(Date.now()),
      ownerId,
      title: input.title,
      note: input.note || 'No notes yet.',
      priority: input.priority,
      dueLabel: input.dueLabel,
      dueAt: input.dueAt,
      done: false,
      subs: input.subs,
      isSynced: false,
      isDeleted: false,
      updatedAt: Date.now(),
    };
    realm.write(() => realm.create(TaskRecord, task));
    dispatch(taskAddedLocal(task));
    await syncReminderForTask(task, getState().settings.remindersEnabled);
  };
}

export function taskToggled(id: string): AppThunk<Promise<void>> {
  return async (dispatch, getState) => {
    const realm = getOpenRealm();
    const record = realm?.objectForPrimaryKey(TaskRecord, id);
    if (!realm || !record) return;
    realm.write(() => {
      record.done = !record.done;
      record.updatedAt = Date.now();
      record.isSynced = false;
    });
    dispatch(taskToggledLocal(id));
    await syncReminderForTask(toTask(record), getState().settings.remindersEnabled);
  };
}

export function taskDeleted(id: string): AppThunk<Promise<void>> {
  return async dispatch => {
    const realm = getOpenRealm();
    const record = realm?.objectForPrimaryKey(TaskRecord, id);
    if (!realm || !record) return;
    // Tombstone rather than a hard delete, so a delete made offline can
    // still be pushed to Firestore by the sync engine (src/features/tasks/syncEngine.ts).
    realm.write(() => {
      record.isDeleted = true;
      record.updatedAt = Date.now();
      record.isSynced = false;
    });
    dispatch(taskDeletedLocal(id));
    await cancelTaskReminder(id);
  };
}

export function subtaskToggled(input: { taskId: string; index: number }): AppThunk {
  return dispatch => {
    const realm = getOpenRealm();
    const record = realm?.objectForPrimaryKey(TaskRecord, input.taskId);
    const sub = record?.subs[input.index];
    if (!realm || !record || !sub) return;
    realm.write(() => {
      sub.done = !sub.done;
      record.updatedAt = Date.now();
      record.isSynced = false;
    });
    dispatch(subtaskToggledLocal(input));
  };
}
