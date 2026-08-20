import { getApp } from '@react-native-firebase/app';
import { collection, doc, getDocs, getFirestore, query, setDoc, where } from '@react-native-firebase/firestore';
import { env } from '@/config/env';
import type { Task } from '@/features/tasks/tasksSlice';

const firestore = getFirestore(getApp());
const tasksCollection = collection(firestore, env.firestoreTasksCollection);

// isSynced is a local-only (Realm/Redux) concept - once a document is in
// Firestore it's synced by definition, so it never gets written there.
type TaskDoc = Omit<Task, 'id' | 'isSynced'>;

export async function pushTaskToFirestore(task: Task): Promise<void> {
  const fields: TaskDoc = {
    ownerId: task.ownerId,
    title: task.title,
    note: task.note,
    priority: task.priority,
    dueLabel: task.dueLabel,
    dueAt: task.dueAt,
    done: task.done,
    subs: task.subs,
    isDeleted: task.isDeleted,
    updatedAt: task.updatedAt,
  };
  await setDoc(doc(tasksCollection, task.id), fields);
}

export async function fetchRemoteTasksForUser(ownerId: string): Promise<Task[]> {
  const remoteQuery = query(tasksCollection, where('ownerId', '==', ownerId));
  const snapshot = await getDocs(remoteQuery);
  return snapshot.docs.map(document => ({
    id: document.id,
    isSynced: true,
    ...(document.data() as TaskDoc),
  }));
}
