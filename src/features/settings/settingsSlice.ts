import { createSlice } from '@reduxjs/toolkit';

interface SettingsState {
  remindersEnabled: boolean;
}

const initialState: SettingsState = {
  remindersEnabled: true,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    remindersToggled(state) {
      state.remindersEnabled = !state.remindersEnabled;
    },
  },
});

export const { remindersToggled } = settingsSlice.actions;
export default settingsSlice.reducer;
