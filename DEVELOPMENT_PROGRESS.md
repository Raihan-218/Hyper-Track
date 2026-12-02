# Hyper Track Rebuild Progress

Updated: 2026-12-02

## Phase status

| Phase | Status | Notes |
| --- | --- | --- |
| 1. APK behavior discovery | Complete | Product behaviors and evidence boundaries are in `PRODUCT_BEHAVIOR_SPEC.md`. |
| 2. Architecture and design foundation | Complete | Local-first SQLite and feature boundaries are in `APP_ARCHITECTURE.md`. |
| 3. App shell and visual system | Implemented; basic Android launch verified; full visual review pending | Dark screenshot-backed theme, route structure, reusable UI primitives, five-tab navigation, and screen shells are in place. The debug app now installs and reaches the Today screen on the emulator; broader screen-by-screen visual review remains. |
| 4. Local database and backup compatibility | Implemented; host validation passed; Android database/backup workflows pending | APK-matched schema, singleton initialization, typed read repositories, persisted appearance/profile settings, and validated transactional JSON restore/export are implemented. The debug app now loads its JavaScript bundle, but SQLite startup with restored user data and on-device backup/restore interactions have not been exercised. |
| 5. Core productivity workflows | Implemented; code and bundle validation passed | Tasks, habits, projects, goals, milestones, dashboard, XP history, and historical analytics now use local SQLite data. Regression tests and Android bundle export pass. Exact level threshold curve remains unverified against the reference, so no threshold progress is fabricated. |
| 6. Reminders and remaining interactions | Implemented; code/config validation passed | On-device notification timing and permission flows are deferred to Phase 7. |
| 7. Regression and device verification | In progress | Regression suites, canonical Android debug build/install, dashboard launch, task/EXP persistence, scheduled task notification after reboot, Android backup export/restore, and the Settings erase flow have been verified on an emulator. Physical-phone verification remains. |
| 8. Release build and handoff | In progress | Proceeding at the user's direction while the Xiaomi phone install delay blocks physical verification. A compact arm64 release APK is built and statically verified; install/launch on the phone remains pending. |

## Phase 3 validation

- `npm run typecheck` — passed.
- `npx expo config --type public` — passed; resolved to Expo SDK 58, portrait orientation, `app.hypertrack.mobile`, and network permissions blocked.
- `npx expo install --check` — reported dependencies up to date using Expo’s local bundled map; the check noted that network access was disabled, so registry metadata could not be refreshed.
- `npm ls --depth=0` — passed; declared Expo, React Native, and TypeScript packages resolved.
- `npx expo export --platform android --output-dir .expo/phase3-validation --no-minify` — passed; Metro bundled 1,146 modules and exported a 2.5 MB Hermes JavaScript bundle. The temporary export output was removed afterward.
- Android release preview — JavaScript bundling and Gradle configuration succeeded, then native compilation failed at `:react-native-worklets:buildCMakeRelWithDebInfo[arm64-v8a]`. Ninja could not create its generated object directory: the resolved path is 261 characters, while the source directory exists. This points to a Windows generated-path length limit. No Android build setting was changed in this phase.
- Emulator — ADB and `Medium_Phone` boot succeeded, but the app was not installed because native compilation failed. The emulator was shut down after the preview attempt.

## Phase 3 boundaries

The feature screens remain presentation shells. Task/habit/project/goal workflows, analytics, XP calculations, and reminder scheduling remain for later phases. Phase 4 adds the local data layer and Settings backup operations only; it does not start Phase 5 workflows.

## Phase 4 implementation

- Added the APK-observed `hypertrack.db` schema and indexes at `user_version = 1`, WAL setup, exclusive migration transactions, retryable connection initialization, and a visible startup error state. Profile seeding uses `INSERT OR IGNORE` so restarts and migrations do not replace an existing name or progression.
- Added typed local query repositories for profile, tasks, projects, habits/check-ins, goals/milestones, XP history, and key/value preferences.
- Added backup version-1 validation matching the supplied JSON: one profile row plus the seven observed arrays. Validation rejects malformed tables, duplicate IDs/logs/XP references, invalid date-only values, broken project/habit/goal references, and unsupported versions before opening a write transaction.
- Export reads a consistent SQLite snapshot and writes a dated JSON file for Android sharing. Restore confirms replacement, preserves local `storage` preferences (omitted by the APK backup contract), replaces backed-up rows in one exclusive transaction, checks row counts, and leaves raw timestamps/date-only strings unchanged.
- Settings now loads/saves the profile name and persisted appearance preference and enables backup export/restore. Clear-all remains disabled for the later settings-interaction phase.
- The supplied backup validated successfully: 1 profile, 0 projects, 6 tasks, 2 habits, 11 habit logs, 0 goals, 0 milestones, and 17 XP events. No record text or personal fields were logged.

## Phase 4 validation

- `npm run typecheck` — passed after implementation.
- `npm run test:backup` — passed, 5 tests: full version-1 round trip and history preservation, invalid version/duplicate ID/date/reference rejection, successful restore, injected transaction rollback, and validation before opening a transaction.
- Expo config — passed; still resolves SDK 58, package `app.hypertrack.mobile`, portrait mode, and blocked network permissions.
- `npx expo install --check` — dependencies match the local SDK 58 module map. Expo reported that network access was disabled, so registry metadata could not be refreshed.
- The generated debug manifest was inspected after Gradle manifest processing — Android `INTERNET` and `ACCESS_NETWORK_STATE` permissions remain absent.
- `npm ls --depth=0` — passed; Expo SQLite 58.0.18, Document Picker 58.0.5, Sharing 58.0.24, and FileSystem 58.0.15 resolve.
- Android Metro export — passed; 1,198 modules bundled and produced a 2.7 MB Hermes bundle. Temporary export output was removed after inspection.
- In-memory SQLite integration check — executed the schema from `schema.ts`, loaded the supplied backup, verified table counts and `PRAGMA integrity_check`, simulated a failed write and confirmed rollback, and confirmed profile seeding does not overwrite an imported profile.
- Gradle dependency insight — passed; `expo.modules.sqlite:58.0.18` resolves on the Android debug runtime classpath through Expo autolinking.
- Canonical `:app:assembleDebug` attempt — failed at `:react-native-worklets:buildCMakeDebug[arm64-v8a][worklets]`. Ninja reports it cannot create `CMakeFiles/worklets.dir/D_/Project/hyper-track-starter/hyper-track/apps/mobile/node_modules/react-native-worklets/Common/cpp/worklets`. No Android build configuration was changed.
- `adb devices -l` — no device/emulator was connected. App installation, SQLite runtime startup, on-device backup share/picker, and restore UI remain unverified.

## Phase 4 boundary and remaining verification

The earlier Phase 4 status above records the state at that milestone. Native build and basic emulator launch are verified; Android database/backup workflow verification and broader visual review remain outstanding for the later verification phase.

## Android CMake and runtime follow-up (2026-12-01)

- Root cause of the native build failure: CMake 3.22.1 paired with Ninja 1.10.2 generated Windows paths longer than Ninja's supported path handling. Windows long-path support and the earlier mapped-drive attempt did not fix Ninja's generated object paths. This was not an Expo/React Native/Reanimated compatibility failure.
- Fix: use the already installed CMake 3.31.6 (bundled Ninja 1.12.1) through the user-level Gradle property `android.cmakeVersion=3.31.6` in `%USERPROFILE%\.gradle\gradle.properties`. This is a machine-local SDK selection; project dependency versions, New Architecture, and app package ID were not changed.
- The canonical Android build succeeded with `apps/mobile/android/gradlew.bat assembleDebug --console=plain`. The full native build completed successfully; a subsequent debug rebuild after the manifest-only change below completed in 35 seconds.
- Runtime diagnosis found a second, independent issue: the app intentionally removes `android.permission.INTERNET` from its main manifest, so the debug app could not open a Metro socket (`EPERM`). Added the permission only in `apps/mobile/android/app/src/debug/AndroidManifest.xml`; the release policy remains blocked in `app.json` and the main manifest. The test server was bound to localhost and reached over `adb reverse`; no LAN server was used.
- Installed the canonical debug APK on the clean `Medium_Phone` emulator. Metro bundled `expo-router/entry.js` (1,354 modules), Android logged `Running "main"`, and the app remained foregrounded on the Today screen. A screenshot is at `apps/mobile/android/app/build/hyper-track-debug.png`. The test database was empty, so its dashboard shows the designed empty/default data state.
- Debug APK: `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`, 242,796,668 bytes (242.8 MB / 231.5 MiB). This is a universal debug APK with development tooling and four ABI slices; it is not a release-size measurement.
- Remaining validation: install on a physical Android phone; exercise SQLite initialization with the supplied backup and test backup/restore UI; review other screens visually; build and measure an optimized release APK. CMake emits existing deprecation warnings, but the build has no native compilation errors.

## Phase 5 implementation (complete)

- Implemented local SQLite workflows in `apps/mobile/src/database/repositories/workflowRepository.ts`: task create/edit/delete/complete/reopen; habit create/edit/archive/check-in; project create/edit/status/delete; goal and milestone create/edit/delete/complete/reorder. Related links, historical events, and check-in logs are handled transactionally.
- Task and habit screens support the reference workflows, including search and task filters, date/project assignment, weekday schedules, check-in history, streaks, and archive behavior. Deleting a project clears its task/goal links; deleting a goal keeps XP history.
- Dashboard reads stored profile and level data, today's due tasks, scheduled habits, and actual check-ins. The current level and total XP are shown without inventing a next-level threshold.
- Added schedule-aware streak calculations in `apps/mobile/src/features/workflows/habitMetrics.ts`; streaks respect local date keys, selected weekdays, rest days, missed scheduled days, and an unchecked current day.
- Analytics derives task completions and EXP from persisted XP events, and habit rates from persisted check-ins and schedules. The supplied backup's event types (`task_completed`, `habit_check_in`) are used; absent historical records are not synthesized.
- EXP awards use screenshot-supported values (+10 task, +5 high/urgent task bonus, +5 habit, +20 milestone, +50 goal). Event insertion is idempotent and cumulative profile EXP changes only when a new event is recorded. Undoing completion preserves the historical event.
- Progress and achievements show stored XP and event history. Exact level thresholds were not verified from the available reference evidence; the interface therefore omits threshold-based progress instead of displaying a guessed value. The screenshot's level 2 / 120 total XP / 180 XP to level 3 is insufficient to establish the full progression curve.
- Validation on 2026-12-02: `npm run typecheck` passed; `npm run test:backup` passed (5 tests); `node --experimental-strip-types --test test/workflows/habitMetrics.test.mjs` passed (4 tests); `npx expo export --platform android --output-dir .expo/phase5-final --no-minify` passed (1,201 modules; 2.8 MB Hermes bundle).
- Android workflow interactions were not repeated during this phase. Phase 7 remains the planned device/regression-verification phase; release packaging remains Phase 8. No release build was started.

## Phase 6 implementation (complete)

- Added SDK 58-compatible `expo-notifications` (`58.1.10`) with the Expo config plugin set to `enableRemoteNotifications: false`. The app remains offline-only; Android's blocked network permissions remain configured.
- Added an on-device reminder service that requests notification permission only when the user enables reminders, creates the Android reminder channel before requesting permission, and provides an Open Settings path if permission is denied or later revoked.
- Task reminders store a local wall-time timestamp alongside the existing local due date. Habit reminders store a local `HH:mm` time and repeat on the habit's selected weekdays. Invalid times, malformed schedules, and invalid dates are ignored/rejected; date-only values are not converted through UTC.
- Schedules reconcile at app startup and after task/habit changes, completion, archive, and backup restore. Existing app-owned reminders are replaced or canceled by stable record identity; unrelated scheduled notifications are not touched. Disabling reminders cancels this app's pending reminders while retaining each record's selected time.
- Enabled the confirmed Settings “Erase all data” action with explicit confirmation and backup guidance. Records, XP history, local preferences, and profile progression reset in one SQLite transaction; app reminders are canceled and appearance returns to System.
- Data-backed screens reload on focus so returning from restore/erase reflects the latest local database state.
- Validation on 2026-12-02: `npm run typecheck` passed; reminder and habit-rule suites passed (8 tests); backup suite passed (5 tests); `npx expo install --check` passed using the local SDK map (network unavailable); `npx expo config --type public` passed and retained blocked internet/network permissions; Android Expo export passed (1,266 modules; 2.9 MB Hermes bundle).
- Physical-device permission prompts, notification delivery/timing, reboot behavior, and erase/restore interactions were not exercised here. Android uses best-effort scheduled delivery; without Android exact-alarm access, OS policy or manufacturer battery controls may delay a reminder. These are Phase 7 device checks. No APK or release build was produced in this phase.

## Phase 7 verification (in progress)

- Regression validation on 2026-12-02: `npm run typecheck` passed; reminder and habit-rule suites passed (8 tests); backup suite passed (5 tests); `npx expo config --type public` passed. The resolved app remains `app.hypertrack.mobile` on Expo SDK 58 with remote notifications disabled and network permissions blocked in the shared/release configuration.
- Canonical Android debug build: `apps/mobile/android/gradlew.bat assembleDebug --console=plain --offline` passed. This compiled Reanimated and Worklets native code. Generated `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk` (248,848,917 bytes); installed successfully on the `Medium_Phone` Android emulator. The APK package identifier is `app.hypertrack.mobile`.
- Metro served the development JavaScript bundle successfully. A cold relaunch reached the Today dashboard and logged `Running "main"` without a fatal exception. Initial reload attempts before Metro was available produced a blank screen; after starting Metro and cold-relaunching, dashboard loading succeeded.
- Emulator workflow: created a task, completed it, and confirmed the dashboard's stored total increased by 10 EXP. After force-stop and relaunch, the dashboard still showed 10 total EXP, confirming local persistence for this task/completion flow. No server or sign-in is used by this offline app.
- Reminder runtime: Android's notification permission prompt appeared when reminders were enabled in Settings and was granted. A task reminder was scheduled for 18:02 local time; Android posted its notification (title “Task reminder”, correct task text) while the app was backgrounded at about 18:04. A separate temporary task reminder was scheduled for 18:27 local time, the emulator rebooted without force-stopping the app, and Expo's `NotificationsService` received Android's boot broadcast and restored its RTC_WAKEUP alarm. Android posted “Phase7_reboot_reminder” at about 18:28, roughly one minute late, consistent with best-effort scheduling without exact-alarm access. The temporary task was then deleted; the six restored completed tasks remained. These are emulator results only; physical-device manufacturer battery behavior remains unverified.
- Android backup runtime: Settings export opened the native Android share sheet with `hyper-track-backup-2026-12-02.json`. The supplied version-1 backup was selected from Downloads, validated and restored successfully. The app confirmed 6 tasks, 2 habits, and 17 EXP records restored; the restored completed tasks appeared in Tasks. No cloud transfer was used.
- Reboot runtime: rebooted the emulator without force-stopping the app or clearing app storage. Expo's notifications boot receiver restored a pending task reminder; Android delivered it about one minute late. After reconnecting ADB reverse to Metro, the JavaScript app loaded (`Running "main"`) and the restored Read/Pray habits and 120 total EXP were visible. The temporary test task was deleted afterward and the six restored completed tasks remained. An earlier `monkey` auto-launch attempt reported no activities despite the launcher activity being present; a later app launch succeeded. A transient Android “System UI isn't responding” prompt was dismissed with Wait; the app remained foreground and loaded normally.
- Erase runtime: after explicit approval, confirmed the Settings erase prompt on the emulator and observed its “Data erased” success notice. Settings showed reminders OFF; Tasks showed 0 OPEN and no completed records; Habits showed “No habits yet”; the dashboard showed Level 1 and 0 total EXP. Navigation and empty states remained usable. The backup file was not selected from the Android picker or modified by this check.
- Emulator after erase: Metro loaded the JavaScript bundle, and Today, Tasks, Habits, Calendar, and More all opened. Tasks and habits showed their expected empty states after reset; no fatal app exception appeared in the checked logcat window.
- Phone install limitation: a Xiaomi M2101K6P on Android 12/API 31 is connected. Its “Allow apps from unverified developers” screen requires a 24-hour security delay and a device restart before the setting can be enabled. Two `adb install -r` attempts returned `INSTALL_FAILED_USER_RESTRICTED`; neither installed the release APK or cleared app data. A later package query showed no `app.hypertrack.mobile` package on the phone. Physical-phone verification remains pending until the security delay completes and the user allows the install. Debug APK includes the development INTERNET permission for Metro; this does not change the blocked network permissions in the release configuration.

## Phase 8 release build (in progress)

- At the user's direction, release packaging started before the Xiaomi physical-phone check completed. The device requires a 24-hour security delay before sideloading can be enabled.
- The first `assembleRelease` attempt exhausted native JVM memory while the daemon used 167 threads; `hs_err_pid5064.log` identifies an OS native-memory allocation failure. The successful retry limited Gradle to two workers, disabled parallel Gradle execution, and capped Java/CMake processor concurrency. No Gradle or dependency configuration was changed.
- Successful command: `gradlew.bat --no-daemon --max-workers=2 --no-parallel assembleRelease -PreactNativeArchitectures=arm64-v8a --console=plain --offline` with `CMAKE_BUILD_PARALLEL_LEVEL=2` and `JAVA_TOOL_OPTIONS=-XX:ActiveProcessorCount=2`. Reanimated/Worklets and Expo native CMake, the Hermes bundle (1,266 modules), R8 shrinking, and release packaging all passed.
- APK: `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`, 31,764,683 bytes (30.3 MiB). It contains arm64-v8a native libraries only, matching the Xiaomi's arm64 ABI. Metadata reports package `app.hypertrack.mobile`, version 1.0.0, min SDK 24, target SDK 36.
- APK validation: `apksigner verify` passed with APK Signature Scheme v2; `zipalign -c -v 4` passed. The release manifest does not include INTERNET or ACCESS_NETWORK_STATE permissions.
- Signing limitation: the existing Gradle release signing config uses the Android debug keystore. This APK is suitable for local sideload testing after the Xiaomi restriction clears, but it is not a production Play Store artifact. A privately managed release/upload key is not present in the project.
- Runtime limitation: this arm64-only release APK cannot be launched on the x86_64 emulator. The emulator's debug build already passed JS loading and five-tab navigation checks; this specific release APK has not yet been installed/launched because the physical Xiaomi install is still blocked. Phase 8 handoff remains in progress until release runtime and signing expectations are resolved.
