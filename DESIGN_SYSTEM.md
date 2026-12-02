# Hyper Track — Visual System

Status: Phase 3 foundation, calibrated against the reference APK screenshots supplied on 2026-12-01.

## Visual direction

Hyper Track uses a quiet, focused dark interface with warm amber as its single primary accent. Its visual character comes from spacing, type scale, restrained outlines, and consistent navigation—not decorative gradients or heavy shadows. The supplied APK screenshots are the source for the dark appearance and screen hierarchy. The light palette is provisional until a light-mode reference is available.

## Color

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `background` | `#19191B` | `#FFFBEB` | Main app canvas |
| `surface` | `#262629` | `#FFFFFF` | Panels, navigation surface |
| `surfaceMuted` | `#202023` | `#FEF3C7` | Subtle grouping and controls |
| `surfaceEmphasis` | `#392B10` | `#FFF1CC` | Today focus / level panel |
| `focusBorder` | `#5D4619` | `#E9D18C` | Focus panel outline |
| `focusTrack` | `#57451F` | `#E7D6AD` | Progress track within focus panel |
| `text` | `#F5F5F5` | `#292524` | Primary copy |
| `textMuted` | `#A09FA5` | `#78716C` | Labels, supporting copy |
| `border` | `#414146` | `#E7E5E4` | Panel and control outlines |
| `accent` | `#FFA500` | `#F5A000` | Selection, progress, primary actions |
| `success` | `#4ADE80` | `#15803D` | Completed state |
| `danger` | `#F87171` | `#B91C1C` | Missed/error state |

The dark values are close visual estimates from the supplied screenshots; the APK’s icon background and notification accent independently confirm the warm cream and amber direction. Keep screen components on semantic tokens. Do not hard-code new colors unless they describe a data status and have a named token.

## Type and hierarchy

- Page title: 30–32sp, semibold or bold; one per screen.
- Section heading: 18sp, semibold.
- Body: 16sp, regular; use for task, habit, and menu names.
- Secondary: 14sp, regular; use for supporting detail and dates.
- Label: 12sp, semibold, uppercase, muted, with modest tracking.
- Key metrics: 30–32sp, bold; the number leads and its label follows.
- Use tabular numerals for changing counts where practical. Keep copy brief and avoid all-caps body text.

## Spacing and shape

Use a 4sp base scale: 4, 8, 12, 16, 20, 24, 32, 40. Main mobile gutters are 20–24sp; related controls use 8–12sp gaps; sections use 20–24sp vertical separation. Panels use a 20–22sp radius and a thin outline. Controls use 10–16sp radii; pills are reserved for filters, status chips, streaks, and bottom navigation. Keep shadows minimal and use elevation only where a floating action must separate from content.

## Components and states

- Panels: surface fill, one-pixel border, consistent internal padding. Use panel groupings only when they improve hierarchy.
- Primary action: amber fill with dark text, generous touch height, one clear action per context.
- Secondary action: outlined surface control. Destructive actions use danger/quiet styling and require confirmation when connected.
- Segments and filters: muted track, outlined selected option, amber selected text or accent.
- Progress: slim amber track; retain a visible neutral track in both themes. Never show a made-up value.
- Empty states: concise explanation, optional line icon, then one relevant action. Do not fill empty screens with sample records.
- Loading, disabled, pressed, and selected states must be visible and use the same component tokens. Motion is short and restrained; honor reduced-motion preferences when animation is added.
- Icons: simple outlined, consistent stroke weight. Use a small coherent set; avoid emoji as navigation or action icons.

## Navigation and screen purpose

The persistent bottom bar has exactly five destinations: **Today**, **Tasks**, **Habits**, **Calendar**, **More**. It is a dark outlined pill with an amber selected treatment and stays clear of the Android gesture/navigation area. An amber add button floats above it on Today, Tasks, Habits, and Calendar.

- **Today:** local date and greeting; streak badge; focus and level card first; daily metrics; habit check-ins; weekly analytics and achievements links.
- **Tasks:** open count and title; calendar shortcut; search; All / Today / High priority / Backlog filters; focused task list or centered empty state.
- **Habits:** completion and streak summary; state legend; readable habit rows with weekday history and a prominent check-in affordance.
- **Calendar:** Week / Month selector; period navigation; compact calendar grid; selected date’s scheduled habits and activity.
- **More:** profile and level progress; Plan & Review links (Projects, Goals, Analytics, Progress & achievements); Settings & backup; offline reassurance.
- **Analytics:** period selector/navigation; four KPI summaries; task, habit, and XP visualizations; empty state when the selected period has no records.
- **Progress & achievements:** level summary; streaks; XP rules; badge grid; recent XP history.
- **Settings:** name, appearance, reminders, and local backup/restore/data actions.

## Responsive behavior

The supplied product is a portrait-first phone app. Preserve comfortable touch targets (at least 44sp), avoid horizontal overflow, and keep the five destinations readable on narrow phones. At wider widths, cap content width and use available space for balanced columns; do not enlarge every control with the viewport. Calendar and analytics can gain columns, while form and list reading widths stay constrained.

## Evidence boundaries

The dark palette, five navigation destinations, page order, screenshot-specific content hierarchy, outlined panel language, amber emphasis, and floating add action are screenshot-backed. Exact hex values are estimates. The light theme, exact typeface, animations, and some current control behavior were not visible in the screenshots and remain provisional. Data values and history must come from the imported local backup/database in later phases; this shell uses placeholders and empty states only.
