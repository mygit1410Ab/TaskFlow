# Interview prep notes - TaskFlow

Personal notes for talking through this project. Organized by the decisions
I'd expect to get pushed on, not by feature.

## "Why Realm over SQLite?"

The assignment allows either. I went with Realm because:
- It's an object database, so `TaskRecord` in `src/db/schemas/Task.ts` maps
  almost 1:1 to the `Task` shape used in Redux and in Firestore - no
  hand-written row ↔ object mapping layer.
- Reactive queries mean a Realm-backed thunk can notify the UI on write
  without me building a manual pub/sub layer on top of raw SQLite.
- Schema migrations are declarative (`schemaVersion` + property diffs)
  rather than hand-written `ALTER TABLE` SQL.

Tradeoff I'd own honestly: Realm is a bigger native dependency (bundle
size, and its own release cadence to track) than SQLite, and if I ever
needed complex relational queries or joins across many entity types, SQL
would be the more natural fit. For a single `tasks` collection with
embedded subtasks, the object-database model won out.

## "Why `@react-native-firebase` instead of the Firebase JS SDK?"

The JS SDK talks to Firebase over REST/websocket and doesn't integrate as
cleanly with app background states, token refresh, or native push. The
native SDK (`@react-native-firebase/*`) is what actually gets used in
production RN apps for this reason - it also gives Crashlytics/Analytics
for free later if this went further than the take-home scope.

## "Walk me through the offline sync design."

`syncEngine.ts`'s `runSync(uid)` is push-then-pull, in that order
deliberately:
- **Push:** every Realm record with `isSynced: false` gets written to its
  Firestore doc (id as the doc id), then flipped to `isSynced: true`
  locally. This runs first so a push that just happened can't immediately
  get overwritten by the pull step reading stale server state.
- **Pull:** fetch every remote doc where `ownerId == uid`, and for each one,
  overwrite the local Realm record only if `remote.updatedAt >
  local.updatedAt`. Anything not strictly newer is left alone (it's either
  already in sync, or it's a local edit still waiting to be pushed).
- Deletes are tombstoned (`isDeleted: true`) rather than removed outright,
  so a delete made offline still pushes correctly, and a delete pulled from
  another device removes the row from Redux the same way a local delete
  does - Realm keeps the tombstone in both cases so it can't be
  resurrected by a stale pull later.
- **Trigger points:** on reconnect and on sign-in-while-online (both via
  `useSyncEngine`'s NetInfo listener), plus a manual "Sync now" in the UI.
- Conflict policy is last-write-wins on `updatedAt`, whole-record - I'd
  flag honestly that this means two offline edits to *different fields* on
  the same task will have one clobber the other on sync, not merge. A more
  careful version would do field-level merge; I judged that not worth the
  complexity for a task manager's stakes in the time available, but it's
  the first thing I'd point to as the "known simplification," not
  something I'd pretend wasn't a tradeoff.

## "Why Redux Toolkit's entity adapter for tasks?"

The task list is exactly the case `createEntityAdapter` is for: a
collection keyed by id, read as a sorted list, updated by id constantly
(toggle done, edit a field). It gives me `selectAll`/`selectById` for free
and keeps updates O(1) instead of `.map()`-ing the whole array on every
toggle.

## "Walk me through how task CRUD actually persists now."

`tasksSlice`'s `taskAdded`/`taskToggled`/`taskDeleted`/`subtaskToggled` are
thunks: each does a `realm.write()` first, then dispatches an internal
`*Local` plain reducer to update Redux with the same result. Screens still
call `dispatch(taskToggled(id))` exactly like they did against the Phase 1
placeholder reducers - the public name and shape didn't change, only what's
inside. That was deliberate sequencing from Phase 1, not luck: I designed
the action shapes around what a Realm write would eventually need before
Realm was actually wired in.

Deletes set `isDeleted: true` in Realm rather than removing the row (same
tombstone idea the sync design uses), and `taskAdded` needs `ownerId` for
the eventual per-user Firestore documents, so I only pass the pieces of
Redux state each thunk actually needs (like `auth.user.uid`) rather than
importing `RootState` into the slice file - avoids a circular import
between `store/` and `features/tasks/`.

## "Why one Realm file per user instead of one shared file with an ownerId filter?"

Both would work; I went with `openRealmForUser(uid)` writing to a
`<uid>.realm` path because it makes cross-account leakage structurally
impossible rather than something every query has to remember to filter
for - if a query forgets an `ownerId` clause on a shared file, someone
sees another account's tasks. With one file per user, a forgotten filter
just means an unnecessary predicate, not a data leak. Cost is
`useTasksSession` needing to open/close explicitly on sign-in/out, which
is a few lines against that guarantee.

## "Why build swipe-to-delete with PanGestureHandler + Animated instead of Reanimated?"

`react-native-gesture-handler`'s own `Swipeable`/`ReanimatedSwipeable`
components need `react-native-reanimated` as a peer, which isn't installed.
Pulling in Reanimated - another sizeable native dependency with its own
Babel plugin - for a single binary open/closed swipe felt disproportionate,
so I wired the pan gesture straight to an `Animated.Value` and a spring
snap instead. If more complex gesture-driven UI shows up later (drag
reorder, richer transitions), that's the point where Reanimated would
actually earn its place.

## "Why a bottom-tab navigator wrapped in a stack, instead of just a stack?"

The product has three peer destinations (Tasks, Add, Profile) plus one
screen (`TaskDetail`) that should cover the tab bar when open. Nesting a
native-stack around the tab navigator gets both: tabs for the peer
screens, full-screen push for detail, without hacking the tab bar's
visibility per-screen.

## "How would you explain the multi-environment setup?"

`react-native-config` + an `ENVFILE` env var per npm script. Each
`.env.<environment>` holds non-secret app config (Firestore collection
name, a debug-logging flag); Firebase credentials deliberately don't live
there - they come from `google-services.json` / `GoogleService-Info.plist`,
which differ per Firebase project rather than per env var. I'd flag that
android wiring (the gradle plugin apply) is done, iOS's scheme-level
wiring needs a manual Xcode step I couldn't verify without a Mac.

## "Walk me through how task reminders work."

`syncReminderForTask(task, remindersEnabled)` in
`src/notifications/reminders.ts` is the one function that owns a task's
reminder state, called from every place a task can change in a way that
affects it - `taskAdded`, `taskToggled` (marking done cancels it, marking
active again reschedules it), and the sync engine's merge step (so an edit
made on another device updates the local reminder too). `taskDeleted`
cancels directly since there's no ambiguity there. Centralizing it this way
means I never had to reason about reminder state at more than one call
site - the alternative (each thunk deciding for itself whether to
schedule/cancel) is exactly the kind of thing that drifts out of sync as
the app grows.

Inside, it cancels if reminders are off / the task is done / it's deleted,
otherwise it schedules a Notifee trigger notification for exactly
`Task.dueAt` (a custom sound plays too - `task_reminder.wav`), skipping
anything already in the past.

## "Where does `dueAt` actually come from - is there a date picker?"

Yes - `@react-native-community/datetimepicker` on the Add screen. It
started as three preset chips (Today/Tomorrow/Next week) deliberately, so
I could ship the reminder *pipeline* (schedule/cancel/reschedule tied
correctly to task lifecycle) working against a simplified input before
adding picker UI on top of it - proving the pipeline first meant that when
the picker did land, it was a pure input-source swap (`AddTaskScreen` now
produces a `Date` instead of picking from a list), not new logic in the
reminder system itself. Android and iOS diverge slightly here: Android's
native picker only supports `date` or `time` individually, so
`openDuePicker` opens the date dialog, then chains into the time dialog on
selection and merges the two Date objects; iOS supports a single
`datetime` mode picker directly.

## "Why request notification permission lazily instead of on app launch?"

Asking for permission before the user has done anything that needs it is a
common way to get an automatic "Don't allow" - iOS in particular only lets
you ask once without the user going to Settings. `ensurePermission()` only
runs inside `scheduleTaskReminder`, so the prompt appears the first time
it's actually earned: right after creating a task with a future due date.

## "Two notification bugs made it past you initially - what were they, and what does that say about the testing gap?"

Worth being direct about both, since they're exactly the kind of thing unit
tests against mocks can't catch:

- **The status-bar icon looked wrong.** I'd never set `android.smallIcon`,
  so Notifee fell back to the app's own launcher icon - except Android
  doesn't render status-bar icons in color at all; it forces everything to
  a white silhouette on the alpha channel. A full-color icon (green
  gradient, cream badge, checkmark) becomes a shapeless white blob under
  that transform, not a recognizable icon. The fix was generating an actual
  silhouette asset - just the checkmark, white on transparent, at all five
  Android densities - from the same source artwork via `sharp`, and pointing
  `smallIcon` at it.
- **Reminders silently didn't fire once the app was killed.** Notifee
  schedules trigger notifications on Android's WorkManager unless you say
  otherwise, and WorkManager is explicitly *deferrable* background work -
  it's built for "eventually, when convenient," not "wake the device and
  show this at 3pm." AlarmManager is the actual OS primitive for
  user-visible timed alerts, and it's what `alarmManager: { type:
  AlarmType.SET_AND_ALLOW_WHILE_IDLE }` switches to.

What it says about the testing gap: my unit tests asserted the *shape* of
the call into Notifee (right id, right timestamp, right title) against a
mock - they had no way to know that shape was wrong at a platform-rendering
level, because that's not something a mock can represent. Both bugs are in
the category "correct as far as the JS/TS type system and my own mock can
see, wrong once real Android gets involved" - which is exactly the
boundary I'd flagged up front (see "How did you decide what to unit test")
as the thing unit tests against mocks can't cover. It's also why I called
out end-to-end device verification as unverified rather than implying the
test suite covered it.

## "Why real font files now, when you skipped them before?"

Not indecision - sequencing. Every earlier phase deliberately avoided
adding a dependency (Reanimated, an icon font, real fonts) before it had a
concrete job to do, so the dependency list stays honest about what's
actually load-bearing. Phase 6 is explicitly the polish pass, so bundling
the real Instrument Sans/IBM Plex Mono files and adding `react-native-svg`
for the tab icons is that same discipline pointed at "now it's time,"
not "we forgot earlier." I'd rather explain a sequenced choice than pretend
everything was done in one pass.

One real wrinkle worth mentioning: Instrument Sans on Google Fonts ships as
a single variable font (no separate Regular/Medium/SemiBold files), so
`typeScale` now selects weight via the `fontWeight` style property against
one `fontFamily` rather than three different family-name strings the way
I'd originally stubbed it. That's the more correct approach for a variable
font anyway, not a workaround.

## "How did you decide what to unit test, given the time you had?"

I prioritized logic with real branching over logic that's just plumbing.
`isRemoteNewer` (the sync conflict rule) got pulled out of `runSync`
specifically so it could be tested as a pure function instead of needing a
Realm/Firestore integration harness - that's the single highest-value test
in the suite, since a conflict-resolution bug is silent and hard to notice
without one. `tasksSlice`'s thunks get tested against a small hand-rolled
fake Realm (a `Map` plus `write`/`create`/`objectForPrimaryKey`) rather than
mocking every method individually, because the thunks' actual contract is
"the Realm write happened and Redux reflects it," and a fake that behaves
like a tiny real database exercises that more honestly than asserting
individual mock calls would. I didn't write tests for the screens
themselves (component/snapshot tests) - given the time available, I judged
the state-and-persistence layer as where a regression would actually hurt,
not the JSX.

## "What would you do differently with more time?"

- Field-level conflict merge instead of last-write-wins for sync.
- A single combined date+time picker on Android (two chained dialogs works,
  but a Material date+time sheet would be one tap fewer).
- Component tests for the screens, not just the state layer.
- Integration tests around the sync engine specifically (the pure
  `isRemoteNewer` unit test covers the conflict rule, but not the full
  push-then-pull orchestration against a real or emulated Firestore).
- Finish the iOS side of the fonts, the notification sound, and the
  multi-environment `.xcconfig` wiring - all three are "needs a Mac," not
  "needs more thought."

## Likely curveballs

- **"What happens if the app is killed mid-sync?"** - Answer honestly:
  not handled yet. The tombstone/`isSynced` design means a resumed sync
  pass is idempotent (it'd just re-push whatever's still marked unsynced),
  but I haven't built the actual resume logic or tested a kill mid-flush.
- **"How do you test this without a real device?"** - `npx tsc --noEmit`,
  ESLint, and Jest all run without an emulator; native builds don't -
  worth saying plainly rather than implying more was verified than was.
- **"Why not Expo?"** - Bare RN CLI was the faster path to Realm and
  `@react-native-firebase`, both of which need custom native code that
  Expo's managed workflow complicates (would need a dev client either
  way, at which point the managed-workflow benefit mostly disappears).
- **"Doesn't your NetInfo listener re-trigger sync on every network event,
  not just offline→online transitions?"** - Fair catch, and yes: I didn't
  debounce it or track the previous connectivity state. It's harmless
  (re-running sync with nothing pending is a cheap no-op read), just not
  as tight as it could be - I'd add an edge-triggered check (`wasOffline
  && isOnline`) before calling this production-hardened.
- **"Have you actually seen a reminder fire?"** - No, and I'd say so
  directly rather than hedge. Notifee's native module needs a real device
  or emulator, which this environment didn't have. The scheduling logic,
  permission flow, and cancel/reschedule wiring are implemented and
  type-checked, but the notification itself has not been visually
  confirmed to appear.
