# Hyper Track — Product Behavior Specification

Status: Phase 1 reference specification, supplemented with Phase 3 screenshot evidence.

## Evidence and limits

Verified in the APK: standalone offline app; package `app.hypertrack.mobile`; Expo SDK 58; SQLite database `hypertrack.db`; tables for profile, projects, tasks, habits, habit logs, goals, milestones, XP events, and key/value storage. The bundled config disables Android internet/network permissions. The APK includes local notification, SQLite, document-picker, and sharing support. Settings include theme/reminder/backup options. Backup/restore uses JSON and restore is confirmed by the user.

The visible strings and SQL confirm Dashboard, Tasks, Habits, Projects, Goals, Analytics, and Settings/backup experiences. The original TypeScript source and source maps are not in the APK. Static inspection does not establish every control, navigation order, EXP formula, reminder edge case, or screen layout. Those details must be checked against the running reference app before implementation.

Reference screenshots were later provided for Today, Tasks, Habits, Calendar week/month, More, Analytics week/month, Progress & Achievements, and Settings. They confirm the five-item bottom navigation `Today`, `Tasks`, `Habits`, `Calendar`, `More`; More links to Projects, Goals, Analytics, Progress & achievements, and Settings & backup. The screenshots show the dark appearance. They do not prove all interaction details or the light theme.

## Product contract

- All app data is stored locally in SQLite. The app must launch and support its primary workflows in airplane mode.
- No account, server, cloud sync, telemetry, or network-dependent feature is in scope.
- SQLite is the authoritative store; screens update from committed local database state.
- Keep actual completion records and XP events. Do not invent past activity or EXP.
- Dates for habit logs are local calendar date strings; due dates and reminders are separate nullable task fields. Preserve local dates without converting them across time zones.
- Provide an explicit confirmation before destructive restore or erase actions.

## Screens and behavior

### Dashboard

**Purpose:** Show the user’s current productivity state and entry points into core work.

**Evidence:** The bundle contains a dashboard data query, profile XP/level fields, due-task queries, habit completion data, and empty-state copy. Exact widget order and formulas are not confirmed.

**Required behavior:** Read profile, open tasks, due/overdue tasks, completion data, habits, projects, and XP from SQLite. Completing/checking in from the dashboard must use the same persisted action as the relevant feature screen. XP and level display must come from profile/XP records and use the APK’s verified progression rule.

**Empty/error states:** Explain when there are no tasks or habits; do not show fabricated productivity history. Database failures must be visible and must not silently reset the database.

**Acceptance:** Dashboard remains usable offline after force-close/relaunch; metrics reconcile with the underlying task, habit-log, and XP rows.

**Screenshot evidence:** Today uses a local-date greeting with a streak badge; a large focus/level card with a circular daily completion indicator, level/title, EXP progress and three daily metrics; habit check-in tiles; and links to weekly analytics and achievements. Add-task floating action and bottom navigation remain visible.

### Tasks

**Verified task fields:** `id`, `title`, `notes`, `priority`, `status`, `dueDate`, `reminderAt`, `projectId`, `completedAt`, `createdAt`, `updatedAt`.

**Required behavior:** Create, view, edit, complete, reopen, and delete tasks; assign/unassign a project; set or clear due dates and reminders; preserve finished tasks in the completed history. Support filtering/sorting only where confirmed by the reference UI. No recurrence or subtask columns were found in the database schema; do not add those unless runtime inspection proves they exist.

**Evidence-backed states:** Open tasks are queried separately from completed work. The APK says finished tasks are kept in a separate place. Due-date and completed-time indexes support upcoming/overdue/history queries.

**Empty/error states:** Preserve the observed “No matching tasks” and finished-task guidance where appropriate. Invalid or missing task data must produce a recoverable form error.

**Acceptance:** Task CRUD persists across restarts; completion updates completed history and XP exactly once according to the reference behavior; due/reminder values survive edits without date shifts.

**Screenshot evidence:** The page shows an open count, page title, calendar shortcut, search field, filter chips `All`, `Today`, `High priority`, `Backlog`, centered empty state `All clear`, an `Add a task` action, floating plus button, and bottom navigation.

### Projects

**Verified project fields:** `id`, `name`, `description`, `color`, `status`, `createdAt`, `updatedAt`.

**Evidence-backed progress:** Project summaries join tasks and calculate total task count and completed task count. Tasks store `projectId`.

**Required behavior:** Create, edit, view, and delete projects; display task progress; keep project/task relationships consistent after project or task removal. Exact delete semantics (archive versus permanent delete) require runtime confirmation.

**Empty/error states:** Preserve the “No projects yet” guidance. Show an empty project state when it has no tasks.

**Acceptance:** Progress equals the associated task totals; removing a project cannot leave tasks pointing at a missing project.

### Habits

**Verified habit fields:** `id`, `name`, `description`, `color`, `icon`, `daysOfWeek`, `reminderTime`, `archived`, `createdAt`, `updatedAt`.

**Verified completion data:** `habit_logs` stores `habitId`, local `date`, and `createdAt`, with one log per habit per date.

**Required behavior:** Create/edit/archive habits, configure scheduled weekdays and local reminder time, check in for a date, and show completion history/streaks. Check-in must be idempotent for the same habit/date.

**Acceptance:** Schedule and logs persist offline; duplicate taps or retries do not create duplicate logs or XP; archived habits remain consistent with their history.

**Screenshot evidence:** The page begins with done-today, top-streak, and best-ever metrics; each habit row shows icon, name, current/best streak, weekday completion markers, and a circular check-in action. Marker states distinguish done, today, missed, and rest.

### Goals and milestones

**Verified goal fields:** `id`, `title`, `description`, `targetDate`, `status`, `projectId`, `completedAt`, `createdAt`, `updatedAt`.

**Verified milestone fields:** `id`, `goalId`, `title`, `done`, `completedAt`, `position`.

**Required behavior:** Create/edit/complete goals, set an optional target date/project, add/reorder/complete milestones, and show goal progress. Whether goal completion or milestone completion awards XP must be verified from the APK before implementing rewards.

**Empty/error states:** Preserve “No milestones yet” and a clear no-goals state. Reject milestones whose goal does not exist.

**Acceptance:** Milestone order and completion survive restart; goal progress agrees with stored milestones.

### Analytics

**Evidence:** Local analytics query strings cover task totals, completed tasks, habit check-ins, and XP over date ranges. Empty-state copy says trends appear after tasks are completed and habits checked in.

**Required behavior:** Calculate analytics only from stored tasks, habit logs, and XP events. Identify each range and denominator clearly. An empty history must show an empty state rather than a zero score presented as measured productivity.

**Acceptance:** Displayed totals match SQL-backed records for the same date range; changing the selected period does not mutate data.

**Screenshot evidence:** Week/Month selector and previous/next period navigation; four summaries (tasks done, habit rate, XP earned, milestones); task-completion, habit check-in, and XP-per-day charts; and habit-consistency bars. Empty periods show `No activity in this period` with explanatory copy. The screenshots show changes versus a previous period, but the exact comparison window/formula remains unverified.

### Settings, profile, reminders, backup, and restore

**Verified:** Profile name/XP/level; theme and reminder settings; local notifications; JSON export and import; a clear-all-data confirmation. The APK config includes Expo SQLite, localization, sharing, document picker, and notifications.

**Required behavior:** Edit profile name and theme; request notification permission only when needed; schedule local reminders and handle permission denial. Export a dated `hyper-track-backup-*.json` file. Validate backup format/version and required profile before restore. Show counts/confirmation, restore in one SQLite transaction, and leave current data untouched if parsing/validation/transaction fails. Clear-all must warn that tasks, habits, goals, projects, and XP on this phone will be deleted.

**Acceptance:** Export then restore round-trips every supported table; invalid/newer backups do not change the database; cancel leaves data unchanged; successful restore refreshes all visible screens.

**Screenshot evidence:** Settings include name editing, System/Light/Dark appearance selection, a reminders toggle, Your data guidance, Export backup file, Restore from backup file, and Erase all data. More includes a profile/progression card, a Plan & Review group for Projects, Goals, Analytics, Progress & achievements, an App group for Settings & backup, and a fully-offline statement.

**Supplied backup evidence:** The JSON root is `format`, `version`, `exportedAt`, and `data`; format is `hyper-track-backup`, version is `1`, `data.profile` contains one row, and projects/tasks/habits/habit_logs/goals/milestones/xp_events are arrays. The sample contains no `storage` table. Habit log and XP event dates are local `YYYY-MM-DD` values, while timestamps are locale-formatted strings. This describes the supplied backup and is not proof that every locale/old app release emits identical timestamp formatting.

## Navigation and visual matching

Screen names are verified, but navigation placement/order and most layouts are not yet verified. Phase 3 must use screenshots or direct observation of the reference APK before implementing the shell. Keep the portrait orientation and automatic system appearance from the APK config unless runtime inspection shows a user override. Do not invent a focus timer or calendar screen: no corresponding data tables were found.

## Open questions to resolve before implementation

1. What are the exact EXP/level thresholds, streak rules, and award/reversal rules?
2. What are task priority/status values and exact create/edit/delete interactions? Does deletion archive or permanently delete?
3. What are the project/goal completion rules and any associated XP awards?
4. What comparison window/formula produces Analytics deltas?
5. Are archived records included by the reference APK's export query? The supplied version-1 backup establishes the outer format and table fields; archived-record export behavior remains unverified.
6. What notification scheduling behavior and permission-denial UI does the app use?
7. What is the exact calendar selected-day agenda behavior? Only week/month views are visible in the screenshots.
8. Is there a day view, focus session, or any further screen reachable from the Calendar/More routes?
9. What visual details differ in the Light theme?

## Phase 1 acceptance criteria

- Every evidence-backed screen has documented fields, actions, persistence, and empty/error behavior.
- Assumptions and unknowns are explicitly listed and are not treated as settled product requirements.
- Backup/restore, offline behavior, reminders, date semantics, and XP integrity have testable acceptance criteria.
- No application code has been changed in this phase.

## Phase 3 shell note

Phase 3 added Expo Router route files, shared presentation primitives, a theme provider, and screenshot-grounded screen shells. Phase 4 adds local SQLite persistence and backup/restore; product workflow screens remain shells for later phases, with no fabricated activity or backup-imported personal records added to the source.
