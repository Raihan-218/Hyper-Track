# Hyper Track

Hyper Track is a local-first productivity app for managing tasks, habits, projects, goals, milestones, and progress. It runs without an account or backend, stores user data in SQLite on the device, and supports JSON backup export and restore.

The app is built with Expo SDK 58, React Native 0.88, Expo Router, TypeScript, and `expo-sqlite`.

## Features

- **Today dashboard** - Daily metrics, due tasks, habit check-ins, streaks, XP, and level information.
- **Tasks** - Create, edit, search, filter, complete, reopen, delete, and assign tasks to projects.
- **Habits** - Schedule habits by weekday, check in locally, archive habits, and view streak history.
- **Calendar** - Browse activity by week or month.
- **Projects** - Create and track projects and their associated task progress.
- **Goals and milestones** - Organize goals and update ordered milestone progress.
- **Analytics** - Review task completions, habit consistency, XP, and activity over time.
- **Progress** - View XP history and stored achievements.
- **Settings** - Change profile name and appearance, configure local reminders, export or restore backups, and erase all data.

## Offline behavior

Hyper Track is designed to remain fully usable without a network connection.

- The authoritative data store is `hypertrack.db` in the app's SQLite storage.
- There is no account, cloud sync, API server, telemetry, or push backend.
- Android network permissions are blocked in the release configuration.
- Reminders use Expo local notifications and do not require remote notifications.
- Dates used for habits and productivity records remain local calendar values rather than UTC-converted dates.

## Project structure

```text
apps/mobile/
  app/                         Expo Router routes and layouts
  src/
    components/                Shared UI components
    database/                  SQLite schema, repositories, and backup code
    features/                  Productivity workflows and reminder rules
    theme/                     Adaptive theme tokens and provider
  test/                        Backup and workflow unit tests
  app.json                     Expo app configuration
  package.json                 Mobile scripts and dependencies

PRODUCT_BEHAVIOR_SPEC.md       Evidence-based product behavior
APP_ARCHITECTURE.md            Architecture and data boundaries
DESIGN_SYSTEM.md               Visual system and design tokens
DEVELOPMENT_PROGRESS.md        Implementation and verification history
hyper-track-sample-30-day-backup.json
                               Example version-1 backup document
```

## Requirements

- Node.js and npm
- Expo-compatible Android or iOS development tooling
- Android Studio and an Android SDK/emulator for Android development
- On Windows, PowerShell or Command Prompt

The project has no workspace-level package manifest. Run npm commands from `apps/mobile`.

## Getting started

From the repository root:

```powershell
cd apps/mobile
npm install
npm start
```

To start Expo for a specific platform:

```powershell
npx expo start
npx expo start --android
npx expo start --ios
```

Use an emulator, physical device, or Expo development tools. The Android app package identifier is `app.hypertrack.mobile`.

## Validation

Run the TypeScript check and test suites from `apps/mobile`:

```powershell
npm run typecheck
npm run test:backup
node --experimental-strip-types --test test/workflows/habitMetrics.test.mjs
node --experimental-strip-types --test test/workflows/reminderRules.test.mjs
```

You can bundle the Android JavaScript bundle to verify Expo/Metro compilation:

```powershell
npx expo export --platform android --output-dir .expo/readme-validation --no-minify
```

## Android build

The generated native Android project is under `apps/mobile/android` and is ignored by Git. Configure a local Android SDK, then run:

```powershell
cd apps/mobile
npx expo prebuild --platform android
```

Build the canonical debug APK:

```powershell
cd apps/mobile/android
.\gradlew.bat assembleDebug --console=plain --offline
```

Build an arm64 release APK:

```powershell
cd apps/mobile/android
$env:CMAKE_BUILD_PARALLEL_LEVEL="2"
$env:JAVA_TOOL_OPTIONS="-XX:ActiveProcessorCount=2"
.\gradlew.bat --no-daemon --max-workers=2 --no-parallel assembleRelease -PreactNativeArchitectures=arm64-v8a --console=plain --offline
```

Release and debug output is generated under `apps/mobile/android/app/build/outputs/apk/`.

## Backup and restore

Backups use a versioned JSON contract:

```text
{
  format: "hyper-track-backup",
  version: 1,
  exportedAt: "...",
  data: {
    profile,
    projects,
    tasks,
    habits,
    habit_logs,
    goals,
    milestones,
    xp_events
  }
}
```

Export creates a dated JSON file that can be shared through the Android share sheet. Restore validates the complete document and supported record references before replacing the backed-up data in one SQLite transaction. Local preferences stored in `storage` are preserved. Destructive restore and erase operations require user confirmation.

The supplied `hyper-track-sample-30-day-backup.json` can be used as a sample restore document.

## Database

The local database schema is defined in `apps/mobile/src/database/schema.ts`. The app initializes `hypertrack.db`, validates required tables and columns, and uses migrations for schema changes. Initialization or migration failures are surfaced instead of silently replacing the database.

Data changes should be made through typed repositories under `apps/mobile/src/database/repositories`. Multi-table workflows, such as task completion and XP updates, use SQLite transactions.

## Visual design

The interface follows the screenshot-grounded dark theme documented in `DESIGN_SYSTEM.md`:

- Warm amber accent
- Charcoal surfaces and thin borders
- Five-item bottom navigation: Today, Tasks, Habits, Calendar, More
- Persistent amber floating add action on the main productivity screens
- Automatic system appearance with light and dark options

Some exact reference-app details, such as the complete XP level curve and every light-theme interaction, have not been verified and are intentionally not fabricated.

## Documentation

- [Product behavior specification](./PRODUCT_BEHAVIOR_SPEC.md)
- [Architecture](./APP_ARCHITECTURE.md)
- [Design system](./DESIGN_SYSTEM.md)
- [Development progress](./DEVELOPMENT_PROGRESS.md)
