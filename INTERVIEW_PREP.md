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

Not built yet (Phase 4), but the groundwork is already in the schema so
I can talk through the plan concretely:
- Every local write sets `isSynced: false` and bumps `updatedAt`.
- A NetInfo listener triggers a flush when connectivity returns: push
  everything with `isSynced: false`, then pull anything remotely newer.
- Deletes are tombstoned (`isDeleted: true`) rather than removed outright,
  so a delete that happened offline can still be pushed once reconnected
  instead of the record silently reappearing.
- Conflict policy I'd default to: last-write-wins on `updatedAt`, since
  task edits are low-stakes compared to, say, financial data - I'd call
  out that a more careful app (this one, given more time) would probably
  do field-level merge instead of whole-record overwrite.

## "Why Redux Toolkit's entity adapter for tasks?"

The task list is exactly the case `createEntityAdapter` is for: a
collection keyed by id, read as a sorted list, updated by id constantly
(toggle done, edit a field). It gives me `selectAll`/`selectById` for free
and keeps updates O(1) instead of `.map()`-ing the whole array on every
toggle.

## "Why is task CRUD not calling Firebase/Realm yet?"

Deliberate sequencing, not an oversight - I built the navigation/state/
theme shell first with the exact action names and shapes (`taskAdded`,
`taskToggled`, `subtaskToggled`, ...) that the eventual Realm-backed thunks
will use, so swapping the reducer bodies for async persistence in Phase 3
doesn't ripple out to every screen that dispatches them. I'd rather show a
clean seam here than a rushed, half-wired Firestore call.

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

## "What would you do differently with more time?"

- Bundle the actual Instrument Sans / IBM Plex Mono fonts instead of
  falling back to system fonts.
- Field-level conflict merge instead of last-write-wins for sync.
- A proper icon set on the tab bar (currently text-only, deliberately, to
  avoid pulling in an SVG/icon dependency before it earned its place).
- Integration tests around the sync engine specifically, since that's
  where the actual risk in this app lives - the CRUD screens are the easy
  part.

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
