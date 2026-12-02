# Hyper Track — Architecture and Design Foundation

Status: Phase 2 architecture baseline. The Phase 3 shell is now scaffolded in `apps/mobile` against this boundary.

## Constraints from the reference APK

- Expo SDK 58, Expo Router, React Native, TypeScript, and native SQLite are present.
- The SQLite file is `hypertrack.db`; the APK config registers `expo-sqlite`, `expo-localization`, `expo-document-picker`, `expo-sharing`, `expo-notifications`, and the community date/time picker.
- Product data stays on-device. Android Internet and network-state permissions are blocked.
- Android package ID is `app.hypertrack.mobile`; supported ABIs are `armeabi-v7a`, `arm64-v8a`, and `x86_64`.
- The starting workspace had the Phase 1 behavior specification but no app source or Git metadata. Phase 3 has added the canonical Expo Router shell under `apps/mobile`; backend, database, and feature behavior remain unimplemented.

## Proposed project structure

```text
apps/mobile/
  app/                         Expo Router route files and layout only
  src/
    components/                Shared, presentation-only UI primitives
    features/
      dashboard/
      tasks/
      projects/
      habits/
      goals/
      analytics/
      settings/
    database/
      connection.ts            Open hypertrack.db; configure safe pragmas
      schema.ts                Current schema definition
      migrations/               Ordered additive SQL migrations
      repositories/             Typed SQL operations by domain
      backup/                   JSON schema, import/export, restore transaction
    domain/
      dates/                    Local date and reminder conversions
      gamification/              Single source for XP/level rules
    services/
      notifications/            Local notification scheduling
      profile/                  Profile/theme preference coordination
    theme/                      Tokens, themes, typography, spacing
  test/
    unit/                       Pure date, XP, validation, mapping tests
    database/                    Migration, repository, and backup tests
  app.json
  package.json
```

Feature screens read and write through the domain repository for that feature. Route components own navigation and screen composition; repositories own SQL and transactions; domain services own deterministic rules. Shared components stay presentation-only. Do not add a general-purpose ORM or a network/API layer.

## SQLite contract

### Database and initialization

- Open `hypertrack.db` once through a shared connection provider.
- Enable foreign keys and WAL only after verifying those settings against the reference behavior and Expo SDK 58 SQLite support.
- Use `PRAGMA user_version` to select ordered migrations. Each migration runs in a transaction, only adds or safely transforms data, and can resume/retry without resetting user data.
- Back up the current database before any schema migration during development and release testing.
- Surface initialization/migration failures. Never catch an error and silently create an empty replacement database.

### Evidence-backed tables

Preserve the columns and indexes observed in the APK. Any additional columns require a specific workflow need and an additive migration.

| Table | Observed data | Repository responsibility |
| --- | --- | --- |
| `profile` | singleton `id=1`, name, XP, level, created time | Read/update profile and progression snapshot |
| `projects` | name, description, color, status, created/updated times | Project CRUD and task progress query |
| `tasks` | title, notes, priority, status, due date, reminder, project ID, completed/created/updated times | Task CRUD, due/history queries, relationship cleanup |
| `habits` | name, description, color, icon, weekdays, reminder time, archived, timestamps | Habit CRUD and schedule query |
| `habit_logs` | habit ID, local date, created time; unique habit/date | Idempotent check-in and history |
| `goals` | title, description, target date, status, project ID, completion/timestamps | Goal CRUD and milestone progress |
| `milestones` | goal ID, title, done, completion time, position | Milestone CRUD and ordered progress |
| `xp_events` | type, reference ID, amount, label, date, created time; unique type/reference | Idempotent reward history and totals |
| `storage` | key/value | App preferences only; never a second source of domain data |

Use parameterized SQL. Keep foreign-key behavior consistent with the APK; where the original schema has no FK, enforce relationship cleanup in a transaction and cover it with tests.

### Transaction ownership

- Task completion/reopen and related XP event/profile updates commit together.
- Habit check-in and its unique `habit_logs` row commit once per local date; associated XP changes use the same transaction after reward rules are confirmed.
- Goal/milestone state and any verified reward update commit together.
- Project deletion/update and dependent task `projectId` changes commit together.
- Backup restore validates the complete document before opening a transaction, then replaces supported table contents atomically. Rollback leaves the old database intact.

## Repository and domain boundaries

Use small typed repository modules: `profileRepository`, `taskRepository`, `projectRepository`, `habitRepository`, `goalRepository`, `analyticsRepository`, and `backupRepository` (or equivalent feature-local modules if fewer files are clearer).

- Screens call repositories through feature hooks/actions; screens do not contain SQL.
- Repository methods return typed domain records, not raw SQLite cursor objects.
- Analytics queries aggregate actual source rows; they do not generate synthetic history.
- `GamificationService` is the only place that awards/reverses XP or calculates level thresholds. Its exact rules must be verified from the APK before implementation.
- `DatePolicy` distinguishes local `YYYY-MM-DD` habit dates, due dates, timestamps, and local reminder times. No implicit UTC conversion for a date-only value.
- Keep business validation in domain/service functions and database constraints; show field-level errors in forms.

## Navigation and screen organization

Screenshots confirm a five-item bottom bar: Today, Tasks, Habits, Calendar, More. More links to Projects, Goals, Analytics, Progress & achievements, and Settings & backup. Use Expo Router with a bottom-tab route group and stack routes for those More destinations. Keep route files thin and put screen implementations under `src/features/`.

The Calendar has Week and Month controls in the supplied screenshots. The selected-day details and any Day view remain unverified. Focus sessions are not visible and have no dedicated table in the observed schema; do not add a focus timer. The reference config is portrait-oriented and supports tablets. First match the observed Android phone experience; tablet and web layouts are follow-up validation.

## Design system foundation

### Verified visual anchors

- App icon background: `#FFFBEB`.
- Notification accent: `#F59E0B`.
- System appearance is configured as automatic.
- The APK uses a custom adaptive icon and the screenshots show a dark charcoal interface with warm amber selection/accent colors, muted gray labels, outlined dark panels, rounded controls, a pill-shaped bottom navigation surface, and a persistent amber add button on Today/Tasks/Habits/Calendar.

The dark screenshot provides the primary surface/text/border hierarchy. Exact hex values are estimates from screenshots; light-theme colors and system-theme transition still need runtime verification.

### Proposed token groups

- `color`: background, surface, elevated surface, primary, text, muted text, border, success, warning, danger, focus, overlay.
- `space`: 4, 8, 12, 16, 20, 24, 32, 40.
- `type`: display, page title, section title, body, secondary, label, caption, numeric EXP.
- `radius`: small control, standard panel, dialog; confirm actual radii from screenshots.
- `motion`: short press feedback, screen transition, progress feedback; respect reduced-motion settings.
- `elevation`: minimal hierarchy only; avoid large shadows.

Use semantic tokens rather than hard-coded colors in screens. Define light/dark themes only to match modes shown by the APK. Keep touch targets accessible and visual states consistent for press, disabled, selected, loading, success, and error.

## Local reminders

Use Expo Notifications for local scheduled notifications only. Persist reminder configuration in the observed task/habit fields; request permission contextually; explain denial and retain the user’s chosen schedule. Reschedule/cancel notifications when records change or are removed. Use local calendar semantics for schedule time and test daylight-saving and device-timezone changes. Do not add push services.

## Backup and restore boundary

- JSON backup version and exact field contract must be recovered from bundle evidence or generated by the reference app before implementing compatibility.
- Include profile, projects, tasks, habits, habit logs, goals, milestones, XP events, and supported preferences. Confirm archived/deleted records from the original export behavior.
- Validate format/version, required profile, record IDs, relationships, enum values, and local date strings before mutating the database.
- Export through Expo FileSystem and Sharing; import through DocumentPicker. Keep MIME/extension handling compatible with Android’s file provider.
- Restore requires explicit confirmation, one transaction, post-restore integrity checks, and screen refresh only after commit.
- Test malformed JSON, missing tables/fields, unsupported future version, duplicate IDs, invalid references, and rollback.

## Android build and release approach

- Preserve `app.hypertrack.mobile`, SDK 58, min SDK 24, target SDK 36, and the three observed ABIs unless a verified incompatibility requires a documented change.
- Block internet/network permissions in the generated manifest and verify this in the APK.
- Build a standalone release with an embedded Hermes bundle; do not deliver a development client.
- Target a universal release APK at or below 36 MB. Measure release output after each dependency/native-module addition; remove only dependencies proven unnecessary.
- The supplied APK uses a debug certificate, but no matching local keystore is present. Treat seamless in-place update as unverified; preserve the reference app and its data, export a backup before any install/uninstall experiment, and never clear its data as part of validation.

## Phase 2 completion criteria

- A clean source layout and module responsibilities are defined.
- SQLite ownership, migration, relationships, and transaction boundaries are documented.
- Navigation remains grounded in observed screens and does not invent features.
- Design tokens separate verified APK colors from screenshot-dependent choices.
- Reminder, backup, signing, offline, and APK-size constraints are explicit.
- No application code has been added in this phase.

## Phase 3 implementation note

The five main destinations and More stack destinations are represented by thin Expo Router route files. Shared typography, color tokens, panels, buttons, progress bars, empty states, icons, screen framing, and bottom navigation live under `apps/mobile/src/components` and `apps/mobile/src/theme`. Screen compositions are still reference shells; product workflows are implemented in later phases.

## Phase 4 implementation note

- `apps/mobile/src/database/schema.ts` contains the APK-observed tables and indexes as schema version 1. Startup opens `hypertrack.db`, enables the observed WAL mode, applies missing migrations in exclusive transactions, and inserts the singleton profile only when absent. A newer database version or failed initialization is surfaced; the app does not reset the file.
- Typed read repositories expose actual profile, task, project, habit, goal, milestone, and XP rows. The `storage` repository stores local preferences such as the selected appearance.
- The observed JSON contract is `{ format: "hyper-track-backup", version: 1, exportedAt, data }`; `data.profile` is a one-row array and the other seven data collections are arrays. The backup does not contain the `storage` table. Restore leaves those local preferences intact, validates records and references before writing, then replaces the backed-up tables in one exclusive transaction and verifies restored row counts.
- Reference timestamps and local calendar dates are preserved as strings. Habit and XP date-only fields are checked as real `YYYY-MM-DD` dates and never passed through UTC conversion. The supplied backup uses locale-formatted timestamp metadata and row timestamps; import preserves that representation.
- Settings reads and saves the profile name and appearance preference, exports through the Android share sheet, and imports a selected JSON backup only after a replacement confirmation.
- Phase 4 retains the APK-observed schema and does not add backend or network behavior.
