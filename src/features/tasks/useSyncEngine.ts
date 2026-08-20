import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { connectivityChanged } from './tasksSlice';
import { runSync } from './syncEngine';

// Tracks real connectivity (replacing the Phase 1 placeholder toggle in
// TaskListScreen) and kicks a sync pass whenever the device is online and
// signed in - on first mount, on reconnect, and whenever auth resolves
// while already online.
export function useSyncEngine() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(state => state.auth.status);
  const uid = useAppSelector(state => state.auth.user?.uid);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(netState => {
      const online = Boolean(netState.isConnected && (netState.isInternetReachable ?? true));
      dispatch(connectivityChanged(online));
      if (online && status === 'authenticated' && uid) {
        dispatch(runSync(uid));
      }
    });
    return unsubscribe;
  }, [dispatch, status, uid]);
}
