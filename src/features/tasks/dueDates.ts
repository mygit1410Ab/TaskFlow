// Default due date/time for a new task - the Add screen's date/time picker
// starts here and the user adjusts from it.
export function defaultDueDate(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return date;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

// Human-readable label shown on task rows/detail - computed once at save
// time and stored alongside the real dueAt timestamp reminders schedule
// against, so it's just display copy, not the source of truth for "when".
export function formatDueLabel(date: Date): string {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  if (isSameDay(date, now)) return `Today · ${time}`;
  if (isSameDay(date, tomorrow)) return `Tomorrow · ${time}`;
  return `${date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · ${time}`;
}
