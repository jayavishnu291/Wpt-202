# G2 Navigation and G6 Alarm Test Report

## Environment

- Platform: Expo SDK 58 / React Native 0.88.1
- Working repository: `C:\Users\BHUVANESWARI V\WPT-202-sync`
- Integration branch: `golf/sprint1-integration`
- Base commit: `7009e7f` on `golf/sprint1-integration` plus the uncommitted G2/G6 integration changes
- Report updated: 2026-12-02
- Phone brand/model/Android version: **PENDING**
- Android SDK: **INCOMPLETE** (`C:\Android` contains only `platform-tools`; no `platforms` or `build-tools`, so Gradle builds cannot run)

## Automated validation actually executed

| Command | Result |
|---|---|
| `npm run typecheck` | **PASSED** |
| `npm run lint` | **PASSED** |
| `npm test -- --runInBand` | **PASSED**: 22 suites, 332 tests |
| `npm run test:garden` | **PASSED**: 29 tests |
| `npm run check:text` | **PASSED**: 44 files scanned, 0 problems |
| `npm run test:text` | **PASSED**: 14 tests |
| `git diff --check` | **PASSED** (no whitespace errors) |

## Hotel final feedback implemented (2026-12-02)

### A. One-time alarm consumed status

- A fired one-time alarm is marked `consumed = true` in the device-protected native store (`AlarmReceiver.kt`). The record is kept, not deleted.
- The flag survives app termination and reboot because it is persisted in `AlarmStore`; `BootReceiver` skips consumed records.
- `getStatus().scheduled`, `getStoredAlarm` and `readSchedules` expose `consumed`; the TypeScript bridge types include it.
- `applyConsumedStatus` in `src/domain/alarmLifecycle.ts` disables the SQLite alarm row (`enabled = false`, trigger cleared) without deleting it.
- Snooze clears `consumed` and stores the snooze instant separately, so snoozing never disables the alarm.
- `ringingId` is exposed by the native status and reconciliation skips the currently ringing alarm, so a consumed one-time alarm can still be snoozed or dismissed before it is disabled.

### B. Reboot restoration

- A future one-time alarm is restored at its exact instant, never rolled to the next day.
- A missed one-time alarm (`at <= now`) is marked consumed and is not scheduled; JS disables the row on the next reconciliation.
- Repeating alarms are recomputed from their configured repeat days.
- A pending snooze restores its stored snooze instant and keeps the snooze counter; a one-time pending snooze also keeps its cycle.
- `tests/integration/alarmEngineContract.test.ts` asserts all three reboot branches, and lifecycle/service tests cover consumed, repeating and pending-snooze reconciliation.

### C. Notification permission

- `requestNotificationPermission()` is called when an alarm is created/enabled (`src/app/(tabs)/alarms.tsx`, `AlarmListScreen`), and once per alarms-screen visit when an enabled alarm still lacks it.
- The prompt is skipped below Android 13, when already granted, when the native engine is unavailable, and after a denial in the same app session.
- A denial returns `false`; scheduling results carry `reason: 'permission'` and `missingPermissions`, and the UI shows the notification/exact-alarm banner plus a Fix action. No failure is reported as a silent success.
- Tests cover granted, denied, already-granted, repeated-denial, pre-Android-13 and unavailable-engine scenarios.

### D. Previous review requirements rechecked

- Native scheduling failure returns `{ scheduled: false, reason: 'error', nextTriggerAt: null }` and does not persist a fake trigger.
- Deletion cancels natively first (`cancelAlarmSchedule` honours both thrown errors and a `false` result) and only then deletes the SQLite row; the UI keeps the row and shows guidance when cancellation fails.
- Re-scheduling no longer cancels the existing PendingIntent first, so a failed reschedule leaves the previous valid native schedule in place.
- Snooze/dismiss APIs are present in Kotlin and the bridge, with integration tests for their events and reconciliation.
- SQLite and native state are reconciled from events plus the native schedule table.
- The integration continues to use the merged Hotel H2 `modules/alarm-engine`; no second scheduler or service was added.

## G6 lifecycle remediation (2026-12-02)

- Added `src/domain/alarmLifecycle.ts`: pure snooze/dismiss event reconciliation, native schedule alignment, orphan-schedule detection.
- `src/services/alarmScheduling.ts` now reconciles native events and schedules on startup/foreground return, trusts pending native snoozes, cancels orphans, and only schedules enabled alarms that are missing natively.
- Native `AlarmActions.kt` performs snooze/dismiss with snooze-limit enforcement, repeat-aware next trigger and event emission.
- Native snooze counters are no longer reset at fire time for repeating alarms; they reset on dismiss so the per-occurrence limit holds.
- `AlarmEngine.readSchedules` exposes stored alarm state; JS maps native hash ids back to database alarms.
- Per-alarm sound now uses bundled `res/raw` WAV assets; per-alarm vibration is honoured; mission type/level/count/text travel through the native store and ringing screen.
- Permission banners in the alarm list recheck on app foreground return and deep-link to exact-alarm/full-screen settings.
- Android 13+ asks for `POST_NOTIFICATIONS` when an enabled alarm needs it (once per alarms-screen visit); without it the ringing/full-screen notification is not shown by the OS.
- A reboot/time-change during the snooze window now restores the pending snooze instant instead of jumping to the next regular occurrence, and keeps the snooze counter for that occurrence.
- Vibration uses `VibrationEffect` only on API 26+ and falls back to the legacy waveform API below that.
- The native status payload now includes `repeatDays`, matching the TypeScript bridge type.
- New `tests/integration/` suites lock the Kotlin/TypeScript bridge contract (method names, config keys, store keys, event payloads, weekday convention, sound resources) and the service/native orchestration (config propagation, permissions, failure handling, snooze preservation, orphan cancellation, non-Android no-op, notification permission prompt).
- Unit coverage added for create/update/delete/enable/disable/repeat changes, invalid/expired triggers, snooze snapshots, dismiss lifecycle, schedule alignment and orphan detection, plus onboarding gate edge cases.


## G2 code inspection and implementation

- The four bottom tabs remain registered: Home, History, Alarms and Settings.
- Onboarding and Focus are root-level Expo Router stacks and remain outside the bottom-tab navigator.
- The onboarding child components are stored under `src/ui/onboarding/`; `src/app/onboarding/` contains only `index.tsx`, so no helper route is exposed.
- The active Focus screen handles Android hardware back presses by consuming the event while mounted.
- The active Focus screen now has a real countdown and removes its back listener and interval on unmount.
- Tab bar height includes the safe-area bottom inset.
- Safe-area views are used by tabs, onboarding, alarms and Focus screens.
- Shared strings use `t()` and visible/accessibility strings are in `src/text/en.ts`.
- No obsolete translation imports or broken navigation paths were found.

### G2 physical tests remaining

All G2 physical-device checks remain PENDING:

- Verify the four tabs on Android.
- Verify onboarding and Focus do not show the bottom tab bar.
- Press Android hardware back during an active Focus session.
- Verify notch/status-bar and bottom-navigation safe areas.
- Verify old onboarding helper deep links do not open standalone routes.

## G6 code inspection and implementation

- Maximum alarm count is enforced at the UI and repository levels.
- Add Alarm is hidden at five alarms.
- Create, edit, enable, disable, delete and delete confirmation are implemented.
- Time, repeat days and label editing are implemented.
- Label limits use `Intl.Segmenter` grapheme clusters with a Unicode-aware fallback.
- Repository validation now accepts 30 user-perceived label characters and rejects labels above the limit.
- Maths and Shake missions are implemented; Shake is controlled by `SW-06`.
- Maths validation enforces configured difficulty and problem limits.
- Morning Bell, Soft Chimes, Birdsong, Rising Tone, Classic Beep and Strong Bell are available with preview playback.
- Vibration and snooze persist; snooze remains platform/feature aware.
- Defaults are 07:00, every day, Maths medium, two problems, Morning Bell, vibration enabled and snooze disabled.
- Database persistence uses the existing `DatabaseAdapter` and alarm repository.
- No duplicate database implementation or database bypass was added.
- Schema migration 002 preserves existing alarm rows and sets the database-level snooze default to disabled.
- Invalid time, repeat days, label, mission, level, count and sound values are rejected at repository boundaries where applicable.

### G6 physical tests remaining

All G6 physical-device checks remain PENDING:

- Create five alarms and verify Add disappears, then reappears after deletion.
- Edit and persist every alarm field.
- Verify FR-AL-03 defaults on a new alarm.
- Enter 30/35 plain characters and emoji/ZWJ/combining-character labels.
- Verify all six sound previews on the target Android runtime.
- Toggle vibration and snooze.
- Temporarily set `SW-06` false and verify Shake visibility/saving; restore the flag afterward.
- Verify alarm scheduling, ringing and mission behavior on a physical Android phone.
- On Android 13+, verify the notification prompt appears when an enabled alarm needs it, and that ringing/full-screen notifications appear after granting.
- Reboot while a snooze is pending and confirm the alarm still rings at the snooze time with the snooze limit preserved.
- Reboot with a repeating alarm enabled and confirm the next occurrence is restored.
- Confirm no alarm fires at a past timestamp after a reboot.
- Fire a one-time alarm, let it ring, and confirm Snooze still works while the alarm is ringing.
- Dismiss a one-time alarm and confirm it is disabled but still visible in the list.
- Fire a one-time alarm, force-stop the app before dismissing, reboot, and confirm the alarm is disabled rather than re-armed.
- Reboot before a future one-time alarm and confirm it rings at the original instant.

## Hotel review

**PENDING.** The alarm repository and migration changes require Hotel approval before they are considered accepted integration work:

- Grapheme-aware label validation and legacy-row truncation.
- Mission, level, count and sound validation.
- Alarm schema migration 002 and the snooze default.

No Hotel approval has been claimed.

### Open questions for Hotel

- Do the Kotlin changes in this integration need a Hotel review pass on PR #64 before merge?
- Should a missed one-time alarm be disabled silently or show a "missed alarm" note after reboot? The current behavior disables it in SQLite without a user-facing message.
- Should the notification prompt be repeated on a later app launch after a denial, or is once-per-session plus the settings banner enough?

## Android physical testing

**NOT COMPLETED.** No Android device was available. The local Android SDK is incomplete (`C:\Android` has only `platform-tools`, no `platforms`/`build-tools`), so `assembleDebug` was not run. No physical result is reported as passed.
