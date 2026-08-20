import reducer, { authErrored, signedIn, signedOut } from './authSlice';

const initialState = reducer(undefined, { type: '@@INIT' });

describe('authSlice', () => {
  it('starts unknown with no user, until the auth listener resolves a session', () => {
    expect(initialState).toEqual({ status: 'unknown', user: null, error: null });
  });

  it('signedIn moves to authenticated and clears any prior error', () => {
    const user = { uid: 'abc', email: 'a@b.com', displayName: 'Ada' };
    const errored = reducer(initialState, authErrored('network down'));

    const state = reducer(errored, signedIn(user));

    expect(state).toEqual({ status: 'authenticated', user, error: null });
  });

  it('signedOut moves to unauthenticated and drops the user', () => {
    const authenticated = reducer(initialState, signedIn({ uid: 'abc', email: null, displayName: null }));

    const state = reducer(authenticated, signedOut());

    expect(state.status).toBe('unauthenticated');
    expect(state.user).toBeNull();
  });

  it('authErrored records the message without changing status', () => {
    const state = reducer(initialState, authErrored('Incorrect email or password.'));

    expect(state.status).toBe('unknown');
    expect(state.error).toBe('Incorrect email or password.');
  });
});
