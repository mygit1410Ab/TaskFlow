import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type AuthStatus = 'unknown' | 'unauthenticated' | 'authenticated';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  error: string | null;
}

// `status` starts 'unauthenticated' rather than 'unknown' until Phase 2 wires up
// Firebase's onAuthStateChanged listener to resolve a persisted session on boot.
const initialState: AuthState = {
  status: 'unauthenticated',
  user: null,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<AuthUser>) {
      state.status = 'authenticated';
      state.user = action.payload;
      state.error = null;
    },
    signedOut(state) {
      state.status = 'unauthenticated';
      state.user = null;
    },
    authErrored(state, action: PayloadAction<string>) {
      state.error = action.payload;
    },
  },
});

export const { signedIn, signedOut, authErrored } = authSlice.actions;
export default authSlice.reducer;
