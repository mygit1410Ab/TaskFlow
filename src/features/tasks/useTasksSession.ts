import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { loadTasksForUser, tasksSessionEnded } from './tasksSlice';

// Mirrors auth state into the task store's persistence layer: opens the
// signed-in user's Realm and hydrates tasksSlice from it, or closes the
// Realm and clears the list back out on sign-out.
export function useTasksSession() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(state => state.auth.status);
  const uid = useAppSelector(state => state.auth.user?.uid);

  useEffect(() => {
    if (status === 'authenticated' && uid) {
      dispatch(loadTasksForUser(uid));
    } else if (status === 'unauthenticated') {
      dispatch(tasksSessionEnded());
    }
  }, [status, uid, dispatch]);
}
