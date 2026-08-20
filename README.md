# TaskFlow

Cross-platform offline-first task manager built with React Native. Tasks are
edited locally against a Realm database and reconciled with Firestore once
the device is back online, so the app stays fully usable on a flight or in a
dead zone.

Status: **Phase 1 - Foundation & Architecture** is done; **Phase 2 -
Authentication** is in progress (Android wired to a real Firebase project,
iOS pending). See [`PHASES.md`](./PHASES.md) for what's built vs. still
tracked, and [`INTERVIEW_PREP.md`](./INTERVIEW_PREP.md) for the reasoning
behind the bigger calls below.

## Architecture

```
src/
  config/       typed react-native-config wrapper
  db/           Realm schema + instance (local-first storage)
  store/        Redux Toolkit store, typed hooks
  theme/        color tokens, typography, ThemeProvider (light/dark)
  navigation/   Auth stack, bottom-tab app stack, root switcher
  features/
    auth/       authSlice + Login/SignUp screens
    tasks/      tasksSlice + task list/detail/add screens
    profile/    profile/settings screen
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
living inside them.

**State.** Redux Toolkit owns `auth` and `tasks`. `tasksSlice` uses
`createEntityAdapter` since the list is keyed, frequently updated by id, and
benefits from the adapter's built-in selectors instead of hand-rolled array
lookups. Task CRUD is currently plain reducers seeded with sample data;
Phase 3 swaps the reducer bodies for thunks that read/write Realm first
(instant UI feedback offline) and Phase 4 adds the Firestore sync pass on
top - the action names and shapes are designed to survive that swap.

**Offline storage.** Realm (`src/db/schemas/Task.ts`) is the source of truth
on-device. Each record carries `isSynced` / `isDeleted` so the sync engine
can do a cheap tombstone-based reconciliation with Firestore instead of
diffing full documents.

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
| Local notifications | `notifee` (Phase 5) | Handles scheduled/repeating reminders without a custom native module |
| Env config | `react-native-config` | Standard bare-RN multi-environment story (`ENVFILE` + per-platform native wiring) |
| Gestures | `react-native-gesture-handler` | Backing swipe-to-delete task rows (Phase 3) |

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

The design calls for Instrument Sans (UI) and IBM Plex Mono (labels/mono
accents). The font files aren't bundled yet - `src/theme/typography.ts`
references the family names, and React Native silently falls back to the
platform default font until the `.ttf` files are added under
`assets/fonts` and linked (`npx react-native-asset` + `UIAppFonts` entries
on iOS).

### Firebase setup

A Firebase project exists with Email/Password auth enabled.
`android/app/google-services.json` is in place (gitignored) and the
`google-services` Gradle plugin is wired up in `android/build.gradle` /
`android/app/build.gradle`. iOS still needs `GoogleService-Info.plist`
dropped into `ios/TaskFlow/` (gitignored, same as Android) before auth will
work there. Firestore itself isn't wired up yet - that's Phase 4.

Release builds sign with `android/keystore.properties` (gitignored, see
`android/keystore.properties.example` for the template) if present, and
fall back to debug signing otherwise.

## Known limitations

- iOS has no `GoogleService-Info.plist` yet, so Firebase auth is
  Android-only for now.
- Auth calls (`src/api/firebase/auth.ts`) go through the real Firebase SDK,
  but haven't been exercised end-to-end on a device/emulator in this
  environment - sign up, sign in, wrong-password, and cold-start session
  restore are implemented but not manually verified yet.
- Realm's native postinstall (`node-gyp rebuild` / prebuild download) didn't
  run in the environment this was scaffolded in (script-execution is gated
  there); run `npm install` in a normal shell, or `npm approve-scripts`, so
  the native binary actually builds before running the app.
- iOS multi-environment wiring (`ios/Config.xcconfig` + a scheme pre-action
  script) needs a manual step in Xcode - see
  `node_modules/react-native-config/README.md` - this wasn't verifiable
  without a Mac.
- Task list/detail/add screens run on seeded local state, not Realm or
  Firestore, until Phase 3.
- No automated tests beyond the default App render test yet (now with
  Jest mocks for `@react-native-firebase/app`/`auth` under `__mocks__/`);
  Phase 6 adds real coverage for the slices and sync logic.
