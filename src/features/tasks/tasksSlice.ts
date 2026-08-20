import { createEntityAdapter, createSlice, EntityState, PayloadAction } from '@reduxjs/toolkit';

export type Priority = 'High' | 'Medium' | 'Low';

export interface Subtask {
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  note: string;
  priority: Priority;
  dueLabel: string;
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
};

// Seed data so the list/detail/add screens have something real to navigate
// between while Phase 3 replaces these reducers with Realm-backed thunks.
const seedTasks: Task[] = [
  {
    id: '1',
    title: 'Sketch the offline queue banner',
    note: 'Cover the pending-count copy and the reconnect action.',
    priority: 'High',
    dueLabel: 'Today · 4:00 PM',
    done: false,
    subs: [
      { title: 'Match the sync pill colors to theme tokens', done: true },
      { title: 'Wire the queue banner visibility', done: false },
    ],
    isSynced: true,
    isDeleted: false,
    updatedAt: Date.now(),
  },
  {
    id: '2',
    title: 'Review Realm task schema against Firestore',
    note: 'Field-by-field diff before Phase 4 sync work starts.',
    priority: 'High',
    dueLabel: 'Today · 6:30 PM',
    done: false,
    subs: [{ title: 'Confirm subtask nesting shape', done: false }],
    isSynced: true,
    isDeleted: false,
    updatedAt: Date.now(),
  },
  {
    id: '3',
    title: 'Draft empty and error states for the task list',
    note: 'First run, no search results, and sync failure.',
    priority: 'Medium',
    dueLabel: 'Tomorrow',
    done: false,
    subs: [],
    isSynced: true,
    isDeleted: false,
    updatedAt: Date.now(),
  },
  {
    id: '4',
    title: 'Add getItemLayout to the task FlatList',
    note: 'Measured row height is 74px including margin.',
    priority: 'Low',
    dueLabel: 'Yesterday',
    done: true,
    subs: [],
    isSynced: true,
    isDeleted: false,
    updatedAt: Date.now(),
  },
];

const initialState: TasksState = tasksAdapter.setAll(
  tasksAdapter.getInitialState({
    filter: 'Active' as const,
    query: '',
  }),
  seedTasks,
);

// CRUD here is plain client-state for now - Realm-backed persistence and
// Firestore sync replace these bodies in Phases 3-4, the action names stay
// the same so the screens don't need to change.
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
    taskAdded: {
      reducer(state, action: PayloadAction<Task>) {
        tasksAdapter.addOne(state, action.payload);
      },
      prepare(input: { title: string; note: string; priority: Priority; dueLabel: string; subs: Subtask[] }) {
        return {
          payload: {
            id: String(Date.now()),
            title: input.title,
            note: input.note || 'No notes yet.',
            priority: input.priority,
            dueLabel: input.dueLabel,
            done: false,
            subs: input.subs,
            isSynced: false,
            isDeleted: false,
            updatedAt: Date.now(),
          } satisfies Task,
        };
      },
    },
    taskToggled(state, action: PayloadAction<string>) {
      const task = state.entities[action.payload];
      if (task) task.done = !task.done;
    },
    taskDeleted(state, action: PayloadAction<string>) {
      tasksAdapter.removeOne(state, action.payload);
    },
    subtaskToggled(state, action: PayloadAction<{ taskId: string; index: number }>) {
      const task = state.entities[action.payload.taskId];
      const sub = task?.subs[action.payload.index];
      if (sub) sub.done = !sub.done;
    },
  },
});

export const { filterChanged, queryChanged, taskAdded, taskToggled, taskDeleted, subtaskToggled } =
  tasksSlice.actions;
export const tasksSelectors = tasksAdapter.getSelectors<{ tasks: TasksState }>(state => state.tasks);
export default tasksSlice.reducer;
