import { getApp } from '@react-native-firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from '@react-native-firebase/auth';
import type { User } from '@react-native-firebase/auth';
import type { AuthUser } from '@/features/auth/authSlice';

const auth = getAuth(getApp());

function mapFirebaseUser(user: User): AuthUser {
  return { uid: user.uid, email: user.email, displayName: user.displayName };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return mapFirebaseUser(credential.user);
}

export async function signUpWithEmail(email: string, password: string, displayName: string): Promise<AuthUser> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) {
    await updateProfile(credential.user, { displayName });
  }
  return mapFirebaseUser(credential.user);
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

// Fires immediately with the persisted session (or null) on app boot, then
// again on every sign-in/sign-out - this is what resolves auth.status out
// of 'unknown' in useAuthListener.
export function subscribeToAuthChanges(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, user => callback(user ? mapFirebaseUser(user) : null));
}

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address looks invalid.';
    case 'auth/email-already-in-use':
      return 'An account already exists for that email.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/network-request-failed':
      return "Couldn't reach the server - check your connection.";
    default:
      return 'Something went wrong. Try again.';
  }
}
