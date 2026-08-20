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

// Starts 'unknown' - useAuthListener resolves this to 'authenticated' or
// 'unauthenticated' once Firebase reports the persisted session (or lack of
// one) on boot. RootNavigator shows a spinner for the 'unknown' window.
const initialState: AuthState = {
  status: 'unknown',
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
