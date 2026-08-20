// The Add screen offers a few preset due options rather than a full
// date/time picker (deliberate scope cut - see README/INTERVIEW_PREP.md).
// Each preset maps to a concrete default time so reminders
// (src/notifications/reminders.ts) have a real timestamp to schedule
// against instead of just a display label.
export interface DueOption {
  label: string;
  getDueAt: () => number;
}

function atTime(daysFromNow: number, hour: number): number {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date.getTime();
}

export const DUE_OPTIONS: DueOption[] = [
  { label: 'Today', getDueAt: () => atTime(0, 17) },
  { label: 'Tomorrow', getDueAt: () => atTime(1, 9) },
  { label: 'Next week', getDueAt: () => atTime(7, 9) },
];
