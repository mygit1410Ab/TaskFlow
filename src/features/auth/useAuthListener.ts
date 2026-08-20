import { useEffect } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { signedIn, signedOut } from './authSlice';
import { subscribeToAuthChanges } from '@/api/firebase/auth';

// Resolves auth.status out of 'unknown' on boot and keeps Redux in sync with
// Firebase's own session state - sign-in/sign-out screens call the Firebase
// SDK directly and let this listener update the store, rather than
// dispatching signedIn/signedOut themselves.
export function useAuthListener() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges(user => {
      dispatch(user ? signedIn(user) : signedOut());
    });
    return unsubscribe;
  }, [dispatch]);
}
