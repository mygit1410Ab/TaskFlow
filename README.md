# TaskFlow

Cross-platform offline-first task manager built with React Native. Tasks are
edited locally against a Realm database and reconciled with Firestore once
the device is back online, so the app stays fully usable on a flight or in a
dead zone.

Status: **Phase 1 (Foundation)**, **Phase 3 (Task Management)**,
**Phase 4 (Offline Sync)**, and **Phase 5 (Push Notifications)** are done;
**Phase 2 (Authentication)** and **Phase 6 (Polish & Delivery)** are in
progress (Android auth is wired to a real Firebase project, iOS pending;
fonts/icons/tests landed, iOS-specific polish is what's left). See
[`PHASES.md`](./PHASES.md) for what's built vs. still tracked, and
[`INTERVIEW_PREP.md`](./INTERVIEW_PREP.md) for the reasoning behind the
bigger calls below.

## Architecture

```
src/
  api/firebase/ auth.ts, firestore.ts - thin wrappers around the modular Firebase SDKs
  config/       typed react-native-config wrapper
  db/           Realm schema + per-user session (local-first storage)
  notifications/ Notifee-backed reminder scheduling
  store/        Redux Toolkit store, typed hooks
  theme/        color tokens, typography, ThemeProvider (light/dark)
  navigation/   Auth stack, bottom-tab app stack, root switcher, tab icons
  features/
    auth/       authSlice + Login/SignUp screens
    tasks/      tasksSlice + sync engine + task list/detail/add screens
    profile/    profile/settings screen
    settings/   settingsSlice (reminders toggle)
  shared/       cross-feature components (ScreenContainer, etc.)
```

Feature folders own their slice, screens, and components together rather
than splitting by file type (`screens/`, `redux/`, `components/` at the top
level) - a slice and the two or three screens that read it change together
far more often than, say, two unrelated slices do, so keeping them adjacent
keeps the diff for "add a field to a task" inside one folder.

**Navigation.** `RootNavigator` reads `auth.status` from Redux and swaps
between an `AuthStack` (Login, SignUp) and an `AppStack`. The app stack is a
native-stack wrapping a bottom-tab navigator (Tasks / Add / Profile) so that
`TaskDetail` can still be pushed full-screen on top of the tabs instead of
living inside them. Tab icons (`src/navigation/TabIcons.tsx`) are
`react-native-svg` paths matching the approved design exactly, rendered via
module-level (not inline-in-render) icon functions so react-navigation
doesn't see a new component identity - and thus remount the icon - on every
render.

**State.** Redux Toolkit owns `auth` and `tasks`. `tasksSlice` uses
`createEntityAdapter` since the list is keyed, frequently updated by id, and
benefits from the adapter's built-in selectors instead of hand-rolled array
lookups. Task CRUD (`taskAdded`, `taskToggled`, `taskDeleted`,
`subtaskToggled`) is now thunks that write to Realm first, then update
Redux with the same plain-reducer shape Phase 1 shipped - the action names
and call sites in screens never had to change.

**Offline storage.** Realm (`src/db/schemas/Task.ts`) is the source of truth
on-device, one file per signed-in user (`src/db/realm.ts`'s
`openRealmForUser(uid)`) so switching accounts on the same device can't leak
data between them. `useTasksSession` opens that user's Realm and hydrates
`tasksSlice` from it on sign-in, and closes it on sign-out. Each record
carries `isSynced` / `isDeleted` so the sync engine can do a cheap
tombstone-based reconciliation with Firestore instead of diffing full
documents - deletes set `isDeleted: true` rather than removing the row.

**Offline sync.** `src/features/tasks/syncEngine.ts`'s `runSync(uid)` is
push-then-pull: it pushes every Realm record with `isSynced == false` to
Firestore (via `src/api/firebase/firestore.ts`), then pulls every remote
document for that `ownerId` and merges it in. The merge rule is last-write-
wins on `updatedAt` - a remote doc only overwrites the local record if it's
strictly newer, so a push that just happened isn't immediately clobbered by
the pull that follows it. A merged record with `isDeleted: true` gets
removed from Redux the same way a local delete does
(`tasksMergedLocal`/`taskDeletedLocal` both end at `tasksAdapter.removeOne`)
- Realm keeps the tombstone either way. `useSyncEngine` (mounted in
`App.tsx`) watches `@react-native-community/netinfo` and triggers a sync on
reconnect or sign-in; the Task list header's sync pill and queue banner (now
backed by real `tasks.online`/`tasks.syncing` state, not the Phase 1
placeholder toggle) also expose a manual "Sync now".

**Push notifications.** Local only (the assignment's core requirement;
remote/FCM push is the optional bonus, not attempted). The Add screen's Due
field is a real date + time picker (`@react-native-community/datetimepicker`
- Android chains the native date dialog into the time dialog via
`DateTimePickerAndroid.open`; iOS uses the inline `datetime`-mode picker),
producing `Task.dueAt` (epoch ms) directly; `dueDates.ts`'s
`formatDueLabel()` derives the display string ("Today · 5:00 PM", etc.)
from that same date, so the two can't drift apart. `src/notifications/
reminders.ts`'s `syncReminderForTask(task, remindersEnabled)` is the single
entry point CRUD thunks and the sync engine's merge step all call: it
cancels the task's reminder if reminders are off, the task is done, or
it's deleted, otherwise it (re)schedules a Notifee trigger notification for
exactly `dueAt` (skipping anything already in the past), with a custom
sound (`task_reminder.wav`). Notification permission is requested lazily,
the first time a reminder actually needs scheduling, rather than an
upfront cold-boot prompt. `settingsSlice.remindersEnabled` backs the
Profile screen's toggle for real.

Two things that looked fine in code but weren't, once actually tried on a
device: the notification used the full-color app icon as its status-bar
icon, which Android forces to a white silhouette on the alpha channel
regardless - the result was an unrecognizable blob, not "not showing," but
close enough to it. `android/app/src/main/res/drawable-*dpi/ic_notification.png`
is a proper silhouette (just the checkmark, white on transparent, generated
from the same source artwork via `sharp`) wired through `android.smallIcon`.
Separately, notifications didn't survive the app being killed - Notifee's
default trigger mechanism on Android is WorkManager, which is deferrable
background work, not the OS's actual timed-alert mechanism. Trigger
notifications now use `alarmManager: { type: AlarmType.SET_AND_ALLOW_WHILE_IDLE }`
instead, which fires via a broadcast even with the app process dead, and
doesn't need the special exact-alarm permission.

**Theming.** `ThemeProvider` follows the system color scheme by default with
a manual override (see the Profile screen), exposing a small `colors` /
`typeScale` token set consumed directly in `StyleSheet` objects rather than
through a component library, to keep the design tokens - not a third-party
API - as the single source of truth for how a screen looks.

**Multi-environment config.** `react-native-config` reads whichever
`.env.<environment>` file `ENVFILE` points at (see `package.json` scripts).
Environment values are non-secret app config (collection names, feature
flags); Firebase credentials live in native config files instead (see
Firebase setup below), not in `.env`.

## Libraries used

| Concern | Library | Why |
|---|---|---|
| State | `@reduxjs/toolkit`, `react-redux` | Required by the brief; entity adapter fits a keyed, frequently-updated task list well |
| Navigation | `@react-navigation/native`, `native-stack`, `bottom-tabs` | Native-stack for perf, bottom tabs to match the Tasks/Add/Profile IA |
| Offline storage | `realm` | Reactive local queries and a schema close to the TS models, avoids hand-written SQL migrations |
| Auth / cloud sync target | `@react-native-firebase/*` | Native SDK rather than the Firebase JS SDK - better background/offline behavior on RN |
| Local notifications | `notifee` | Handles scheduled trigger notifications (task reminders) without a custom native module |
| Date/time picker | `@react-native-community/datetimepicker` | Native date + time selection for a task's due date, feeding `Task.dueAt` directly |
| Env config | `react-native-config` | Standard bare-RN multi-environment story (`ENVFILE` + per-platform native wiring) |
| Gestures | `react-native-gesture-handler` | Swipe-to-delete on task rows, via `PanGestureHandler` + RN's `Animated` (no Reanimated dependency needed for a binary open/closed swipe) |
| Connectivity | `@react-native-community/netinfo` | Drives the real online/offline state that triggers the sync engine |
| Icons | `react-native-svg` | Renders the bottom tab icons as real vector paths matching the design, instead of an icon font (avoids pulling in a whole glyph set for three icons) |

## Running the app

```sh
npm install
npm start            # Metro, development env
```

Per environment (each sets `ENVFILE` and points Metro/the native build at
the matching `.env.<environment>` file):

```sh
npm run android          # development
npm run android:staging  # staging
npm run android:prod     # production

npm run ios               # development
npm run ios:staging       # staging
npm run ios:prod          # production
```

iOS first-time setup:

```sh
bundle install
bundle exec pod install
```

### Fonts

Instrument Sans (UI) and IBM Plex Mono (labels/mono accents) are bundled
(SIL Open Font License - see `licenses/fonts/`). Instrument Sans ships as
one variable font file; `src/theme/typeScale` selects Regular/Medium/
SemiBold via `fontWeight`, not separate family names, since that's how the
file actually works.

- **Android** - works out of the box. Files live at
  `android/app/src/main/assets/fonts/` and are picked up automatically by
  filename; no gradle changes needed.
- **iOS** - the same files are copied to `ios/TaskFlow/Fonts/` and declared
  in `Info.plist`'s `UIAppFonts`, but iOS also requires the files to be
  added to the Xcode project's "Copy Bundle Resources" build phase before
  they'll actually be found at runtime - drag `ios/TaskFlow/Fonts/*.ttf`
  into the Xcode project (with "Copy items if needed" and the app target's
  membership checked) to finish this. Until then, iOS falls back to the
  system font, same as before these were bundled.

### Notification sound

Reminders play a custom sound (`task_reminder.wav`, sourced from Mixkit -
double-check its license terms before shipping to a store) instead of the
system default.

- **Android** - works out of the box. The file lives at
  `android/app/src/main/res/raw/task_reminder.wav` and is referenced by
  the notification channel (`src/notifications/reminders.ts`). The channel
  ID was bumped to `task-reminders-v2` when the sound was added, because
  Android notification channels are immutable once created on a device -
  without the ID bump, anyone who'd already run the app would keep getting
  the old (default-sound) channel forever.
- **iOS** - same pattern as the fonts: the file is at
  `ios/TaskFlow/Sounds/task_reminder.wav` and referenced in code, but still
  needs to be dragged into the Xcode project's "Copy Bundle Resources"
  build phase to actually be found at runtime.

### Firebase setup

A Firebase project exists with Email/Password auth and Firestore enabled.
`android/app/google-services.json` is in place (gitignored) and the
`google-services` Gradle plugin is wired up in `android/build.gradle` /
`android/app/build.gradle`. iOS still needs `GoogleService-Info.plist`
dropped into `ios/TaskFlow/` (gitignored, same as Android) before auth or
sync will work there. The Firestore collection Realm syncs against is
whichever `FIRESTORE_TASKS_COLLECTION` value is active for the current
environment (see `.env.<environment>`) - no manual Firestore console setup
beyond enabling it is required, since documents are created on first write.

Release builds sign with `android/keystore.properties` (gitignored, see
`android/keystore.properties.example` for the template) if present, and
fall back to debug signing otherwise.

### Testing

```sh
npm test
```

7 suites / 24 tests, all pure unit tests (no emulator, no real native
runtime):

- `authSlice.test.ts`, `settingsSlice.test.ts` - reducer behavior
- `tasksSlice.test.ts` - the exported CRUD thunks (`taskAdded`,
  `taskToggled`, `taskDeleted`, `subtaskToggled`) dispatched against a real
  Redux store, with `@/db/realm` and `@/notifications/reminders` mocked via
  `jest.mock` and a small in-memory fake Realm standing in for the real one
- `syncEngine.test.ts` - `isRemoteNewer`, the last-write-wins comparison
  pulled out of `runSync` specifically so the conflict rule is testable
  without a Realm/Firestore round trip
- `env.test.ts` - the happy path plus the missing-required-var throw (via
  `jest.resetModules` + `jest.doMock` to re-import `env.ts` with a
  deliberately incomplete config)
- `reminders.test.ts` - `syncReminderForTask`'s cancel-vs-schedule branches
  against the `@notifee/react-native` mock

Everything native (`realm`, `@react-native-firebase/*`, `@notifee/react-native`,
`react-native-config`) is stubbed under `__mocks__/` - see Known
limitations for what that means for confidence level.

## Known limitations

- iOS has no `GoogleService-Info.plist` yet, so Firebase auth is
  Android-only for now.
- Auth calls (`src/api/firebase/auth.ts`) go through the real Firebase SDK,
  but haven't been exercised end-to-end on a device/emulator in this
  environment - sign up, sign in, wrong-password, and cold-start session
  restore are implemented but not manually verified yet.
- Realm's native postinstall (`node-gyp rebuild` / prebuild download) didn't
  run in the environment this was scaffolded in (script-execution is gated
  there), so Realm CRUD is implemented and type-checks but hasn't run
  against a real native binary yet; run `npm install` in a normal shell, or
  `npm approve-scripts`, so it actually builds before running the app.
- iOS multi-environment wiring (`ios/Config.xcconfig` + a scheme pre-action
  script) needs a manual step in Xcode - see
  `node_modules/react-native-config/README.md` - this wasn't verifiable
  without a Mac.
- Task add/toggle/delete, the swipe gesture, the sync engine, and
  scheduled reminders are implemented but not manually verified on a
  device/emulator in this environment (see `PHASES.md`) - in particular,
  a Notifee permission prompt and an actual reminder firing have not been
  seen fire for real.
- Unit test coverage (7 suites, 24 tests - see Testing above) is all
  logic-level against mocks, by necessity (no native runtime available
  here). It gives confidence the reducers, thunk orchestration, and
  conflict rule are correct in isolation; it is not a substitute for the
  end-to-end device verification called out throughout this list.
- iOS font and notification-sound bundling are both half-done: files and
  `Info.plist`/code references are in place, but both still need to be
  dragged into the Xcode project's "Copy Bundle Resources" build phase
  (see Fonts/Notification sound above) - not verifiable without a Mac,
  same root cause as the `.xcconfig` item above.
- No exact-alarm permission requested on Android (`SET_AND_ALLOW_WHILE_IDLE`,
  not `SET_EXACT_AND_ALLOW_WHILE_IDLE`), so reminder timing can drift by a
  few minutes under the OS's battery-saving rules rather than firing to
  the second - the tradeoff for not needing the special permission dialog.
- Notifications don't survive a full device **reboot** - Android clears
  AlarmManager alarms on boot, and this Notifee version doesn't register
  its own boot-rescheduling receiver, so a reminder scheduled before a
  reboot needs the app reopened once to get rescheduled. Being killed
  (backgrounded, swiped away, low-memory reap) is handled; a reboot isn't.
- The Android date/time picker chains two native dialogs (date, then
  time) via two sequential `DateTimePickerAndroid.open()` calls rather
  than one combined `datetime` mode, because Android's picker only
  supports `date` or `time` individually - this is the standard pattern
  for this library, not a workaround, but it does mean two taps instead
  of one compared to iOS's single combined picker.
- The sync engine pulls the whole Firestore collection for the signed-in
  user on every run rather than filtering by a last-synced timestamp - fine
  at take-home scale, but a real app with a large task history would want
  an incremental pull (and a composite Firestore index to support it).
- Conflict resolution is last-write-wins on the whole record, not a
  field-level merge - two offline edits to different fields on the same
  task will have one silently overwrite the other on sync. See
  `INTERVIEW_PREP.md` for the tradeoff.
