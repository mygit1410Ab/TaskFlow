import Realm from 'realm';

// Local mirror of the Firestore task document. `isSynced` / `isDeleted` are
// the tombstone fields the Phase 4 sync engine uses to reconcile Realm with
// Firestore without a full round trip on every write.
export class Subtask extends Realm.Object<Subtask> {
  title!: string;
  done!: boolean;

  static schema: Realm.ObjectSchema = {
    name: 'Subtask',
    embedded: true,
    properties: {
      title: 'string',
      done: { type: 'bool', default: false },
    },
  };
}

export class TaskRecord extends Realm.Object<TaskRecord> {
  id!: string;
  ownerId!: string;
  title!: string;
  note!: string;
  priority!: 'High' | 'Medium' | 'Low';
  dueLabel!: string;
  dueAt!: number;
  done!: boolean;
  subs!: Realm.List<Subtask>;
  isSynced!: boolean;
  isDeleted!: boolean;
  updatedAt!: number;

  static schema: Realm.ObjectSchema = {
    name: 'TaskRecord',
    primaryKey: 'id',
    properties: {
      id: 'string',
      ownerId: 'string',
      title: 'string',
      note: { type: 'string', default: '' },
      priority: { type: 'string', default: 'Medium' },
      dueLabel: { type: 'string', default: '' },
      dueAt: 'int',
      done: { type: 'bool', default: false },
      subs: 'Subtask[]',
      isSynced: { type: 'bool', default: false },
      isDeleted: { type: 'bool', default: false },
      updatedAt: 'int',
    },
  };
}
