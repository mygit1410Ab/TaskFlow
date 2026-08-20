# Development phases

Tracking doc for the take-home build. Each phase should leave the app in a
runnable state - later phases replace placeholder logic (seeded local
state, no-op auth) rather than bolting features on unfinished ones.

## Phase 1 - Foundation & Architecture ✅

- [x] Folder structure (`src/config`, `src/db`, `src/store`, `src/theme`, `src/navigation`, `src/features/*`, `src/shared`)
- [x] `@/*` path alias (babel + tsconfig)
- [x] Redux Toolkit store, `authSlice`, `tasksSlice` (entity adapter, seeded sample tasks)
- [x] Theming: light/dark tokens pulled from the design, `ThemeProvider`/`useTheme`
- [x] Navigation shell: `AuthStack`, bottom-tab `MainTabs`, `AppStack`, `RootNavigator`
- [x] Screens built to the design's copy/layout, running on local state: Login, SignUp, Task list, Task detail, Add task, Profile
- [x] Realm schema stub (`TaskRecord`, `Subtask`) - not yet wired to the store
- [x] Multi-env config: `.env.development` / `.env.staging` / `.env.production`, `ENVFILE`-based npm scripts, Android gradle wiring
- [x] `react-native-gesture-handler` installed ahead of Phase 3 swipe-to-delete

## Phase 2 - Authentication (in progress)

- [x] Firebase project created, Android wired up (`google-services.json` + gradle plugin, gitignored)
- [ ] iOS wiring (`GoogleService-Info.plist`) - not added yet, Android-only for now
- [x] Install `@react-native-firebase/app` + `auth`
- [x] `src/api/firebase/auth.ts` - real `signInWithEmailAndPassword` / `createUserWithEmailAndPassword` / `signOut` calls, replacing the Phase 1 no-op dispatches
- [x] Resolve session on cold start via `onAuthStateChanged` (`useAuthListener` drives `auth.status: 'unknown' → ...`)
- [x] Error states for bad credentials / network failure on Login/SignUp (`authErrorMessage` maps Firebase error codes to copy)
- [x] Jest mocks for `@react-native-firebase/app`/`auth` (`__mocks__/`) so tests don't need a real native runtime
- [ ] Manual end-to-end verification against the real Firebase project (sign up, sign in, wrong password, cold-start session restore) - not run yet, no device/emulator in this environment

## Phase 3 - Task Management (CRUD) ✅

- [x] Per-user Realm (`src/db/realm.ts`'s `openRealmForUser(uid)`, file path keyed by uid), opened by `useTasksSession` on sign-in and closed on sign-out
- [x] `tasksSlice`'s CRUD is now thunks (`taskAdded`, `taskToggled`, `taskDeleted`, `subtaskToggled`) that write to Realm first, then update Redux - same names/call shapes as the Phase 1 placeholder reducers, so screens didn't need to change
- [x] Swipe-to-delete on task rows (`PanGestureHandler` + `Animated`, no Reanimated dependency added just for this)
- [x] Add screen's form already dispatched `taskAdded` with the same input shape - now persists through the thunk with no screen change needed
- [x] Deletes are tombstoned (`isDeleted: true`, not removed from Realm) so Phase 4's sync engine can still push them
- [x] Removed the Phase 1 seed task data - `tasksSlice` starts empty and is hydrated from Realm on sign-in
- [x] Jest mock for `realm` (`__mocks__/realm.js`) - the native binding isn't available under Jest (or built at all in this sandboxed dev environment, see known limitations)
- [ ] Manual verification on a real device/emulator (add/toggle/delete/swipe, persisting across app restarts) - not run yet in this environment

## Phase 4 - Offline Sync ✅

- [x] `@react-native-firebase/firestore` - `src/api/firebase/firestore.ts` reads/writes the collection named by `env.firestoreTasksCollection`
- [x] NetInfo connectivity watcher (`useSyncEngine`) - replaces the Phase 1 placeholder toggle in the Task list header with real `state.tasks.online`
- [x] Sync engine (`src/features/tasks/syncEngine.ts`): push-then-pull - pushes every Realm record with `isSynced == false`, then pulls remote docs for the user and merges them in
- [x] Conflict resolution: last-write-wins on `updatedAt`, whole-record overwrite (documented in README/INTERVIEW_PREP.md, including the field-level-merge tradeoff)
- [x] Deletes tombstone through cleanly: `isDeleted: true` pushes like any other field, and a merged remote delete removes the row from Redux (`tasksMergedLocal`) same as a local delete does
- [x] Sync triggers: on reconnect, on sign-in while already online, and manually via the "Sync now" button in the queue banner / tapping the sync pill
- [x] `syncing` state surfaced in the UI (queue banner shows "Flushing write-ahead log…" + spinner)
- [x] Jest mocks for `@react-native-firebase/firestore`, `@react-native-community/netinfo` (official mock via `moduleNameMapper`), and `react-native-config` (needed once `env.ts` was reachable in the test's import graph for the first time)
- [ ] Manual end-to-end verification (two devices/sessions syncing, offline edit + reconnect, conflicting edits) - not run yet, no devices in this environment
- [ ] Not implemented: incremental pull (currently re-fetches the whole collection per user rather than filtering by a last-synced timestamp) - fine at this data scale, called out as a scaling gap in README

## Phase 5 - Push Notifications ✅

- [x] `notifee` install; permission requested lazily the first time a reminder actually needs scheduling (not an upfront cold-boot prompt)
- [x] Added `Task.dueAt` (epoch ms) - the Add screen's preset due chips (`src/features/tasks/dueDates.ts`) now compute a real timestamp, not just the `dueLabel` display string. Deliberate scope cut: no full date/time picker, see README
- [x] Realm schema bumped to `schemaVersion: 2` for the additive `dueAt` field
- [x] `src/notifications/reminders.ts`'s `syncReminderForTask(task, remindersEnabled)` is the single entry point: cancels if reminders are off / task is done or deleted, otherwise (re)schedules 30 minutes before `dueAt` - called from `taskAdded`/`taskToggled` (cancel-or-reschedule on completion toggle) and from the sync engine's merge step (a remote edit updates the local reminder too); `taskDeleted` cancels directly
- [x] New `settingsSlice` (`remindersEnabled`) backs the Profile screen's "Due-date reminders" toggle for real, replacing local-only state; the other two toggles (team updates, biometric lock) stay cosmetic placeholders - out of scope (bonus FCM / biometrics)
- [x] Android manifest: `POST_NOTIFICATIONS` permission added; exact-alarm permission deliberately not requested (inexact scheduling is fine at this scope, avoids Play Store review friction)
- [x] Jest mock for `@notifee/react-native` (`__mocks__/`)
- [ ] (Bonus, not attempted) `@react-native-firebase/messaging` for remote push
- [ ] Manual verification (a scheduled reminder actually firing on a device, permission prompt flow) - not run yet, no device in this environment

## Phase 6 - Polish & Delivery

- [ ] Bundle Instrument Sans / IBM Plex Mono font files, link natively
- [ ] Icon set for the bottom tabs (currently text-only)
- [ ] iOS `.xcconfig`/scheme wiring finished in Xcode
- [ ] Unit tests: slices, sync conflict resolution, env wrapper
- [ ] Performance pass: confirm FlatList `getItemLayout` still matches real row height once fonts land
- [ ] Final README pass (architecture, libraries, run instructions, known limitations already drafted in Phase 1 - revisit once later phases land)
