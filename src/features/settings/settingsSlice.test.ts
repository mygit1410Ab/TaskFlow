import reducer, { remindersToggled } from './settingsSlice';

describe('settingsSlice', () => {
  it('starts with reminders enabled', () => {
    expect(reducer(undefined, { type: '@@INIT' })).toEqual({ remindersEnabled: true });
  });

  it('remindersToggled flips the flag both ways', () => {
    const off = reducer(undefined, remindersToggled());
    expect(off.remindersEnabled).toBe(false);

    const on = reducer(off, remindersToggled());
    expect(on.remindersEnabled).toBe(true);
  });
});
