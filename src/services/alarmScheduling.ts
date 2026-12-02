import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { rules } from '../../config/rules';
import {
  alarmIdToNativeId,
  computeNextTriggerAt,
} from '../domain/alarmSchedule';
import {
  applyConsumedStatus,
  findOrphanNativeIds,
  reconcileAlarmEvents,
  reconcileNativeSchedules,
  type NativeStoredAlarm,
} from '../domain/alarmLifecycle';
import { t } from '../text/t';
import type { Alarm } from '../data/repos/alarms';
import { listAlarms, saveAlarm } from '../data/repos/alarms';
import * as AlarmEngine from '../../modules/alarm-engine/src';

export type AlarmScheduleResult = {
  scheduled: boolean;
  reason?: 'unsupported' | 'permission' | 'error';
  mode?: 'exact' | 'inexact';
  nextTriggerAt?: string | null;
  missingPermissions?: AlarmPermissionKind[];
};

export type AlarmPermissionStatus = {
  exactAlarms: boolean;
  notifications: boolean;
  fullScreen: boolean;
};

export type AlarmPermissionKind = 'exact' | 'notifications' | 'fullScreen';

function isAndroidAlarmEngineAvailable(): boolean {
  return Platform.OS === 'android' && AlarmEngine.isAvailable();
}

/**
 * True when this platform has a native alarm engine that can actually
 * schedule alarms. UI uses this to avoid showing Android-only permission or
 * scheduling errors on iOS and web.
 */
export function supportsNativeScheduling(): boolean {
  return isAndroidAlarmEngineAvailable();
}

export function configureAlarmEngineIfAvailable(): void {
  if (!isAndroidAlarmEngineAvailable()) return;
  try {
    AlarmEngine.configure(
      {
        title: t('alarmRinging.title'),
        body: t('notifications.n05'),
        stop: t('alarmRinging.iosStop'),
        channelName: t('notifications.channelAlarms'),
      },
      {
        startPercent: rules.alarms.volumeRampStartPercent,
        endPercent: rules.alarms.volumeRampEndPercent,
        seconds: rules.alarms.volumeRampDurationSeconds,
      },
    );
  } catch (error) {
    console.error('Unable to configure alarm engine:', error);
  }
}

export function getAlarmPermissionStatus(): AlarmPermissionStatus | null {
  if (!isAndroidAlarmEngineAvailable()) return null;

  try {
    const status = AlarmEngine.getStatus();
    return {
      exactAlarms: status.exactAlarmsAllowed !== false,
      notifications: status.notificationsAllowed !== false,
      fullScreen: status.fullScreenAllowed !== false,
    };
  } catch {
    return null;
  }
}

export async function openAlarmPermissionSettings(
  kind: AlarmPermissionKind,
): Promise<void> {
  try {
    if (Platform.OS === 'android' && AlarmEngine.isAvailable()) {
      if (kind === 'exact') {
        AlarmEngine.openExactAlarmSettings();
        return;
      }

      if (kind === 'fullScreen') {
        AlarmEngine.openFullScreenSettings();
        return;
      }
    } else if (Platform.OS !== 'android') {
      await Linking.openSettings();
      return;
    }

    await Linking.openSettings();
  } catch (error) {
    console.error('Unable to open alarm settings:', error);
    try {
      await Linking.openSettings();
    } catch {
      // No settings handler is available on this platform.
    }
  }
}

// Android does not show the runtime permission dialog again after the user
// denies it twice, but we still avoid calling request() repeatedly in one app
// session so the alarm screen never nags the user. The flag resets when the
// permission is granted from system settings.
let notificationPromptDenied = false;

/** Test hook: clears this session's "already denied" notification guard. */
export function resetNotificationPromptState(): void {
  notificationPromptDenied = false;
}

/**
 * Asks for the Android 13+ notification permission. Alarm ringing uses the
 * foreground-service and full-screen notifications, so this is requested when
 * the user creates or enables an alarm, not on app launch.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!isAndroidAlarmEngineAvailable()) return false;

  const version = typeof Platform.Version === 'number'
    ? Platform.Version
    : Number.parseInt(String(Platform.Version), 10);

  if (Number.isFinite(version) && version < 33) return true;

  try {
    const alreadyGranted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    if (alreadyGranted) {
      notificationPromptDenied = false;
      return true;
    }

    if (notificationPromptDenied) return false;

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    const granted = result === PermissionsAndroid.RESULTS.GRANTED;
    notificationPromptDenied = !granted;
    return granted;
  } catch (error) {
    console.error('Unable to request notification permission:', error);
    return false;
  }
}

/**
 * Cancels a native schedule. Returns true when the native engine has nothing
 * left to cancel, so callers can require cancellation before deleting a row.
 */
export async function cancelAlarmSchedule(id: string): Promise<boolean> {
  if (!isAndroidAlarmEngineAvailable()) return true;
  try {
    const cancelled = await AlarmEngine.cancelAlarm(alarmIdToNativeId(id));
    return cancelled !== false;
  } catch (error) {
    console.error('Unable to cancel alarm schedule:', error);
    return false;
  }
}

function missionTextFor(alarm: Alarm): string | null {
  if (!alarm.mission_type) return null;

  const mission = alarm.mission_type === 'shake'
    ? t('alarmEdit.missionShake')
    : t('alarmEdit.missionMaths');

  return t('alarmList.missionSummary', { mission });
}

export async function syncAlarmSchedule(
  alarm: Alarm,
  now: Date = new Date(),
): Promise<AlarmScheduleResult> {
  if (!isAndroidAlarmEngineAvailable()) {
    return {
      scheduled: false,
      reason: 'unsupported',
      nextTriggerAt: alarm.next_trigger_at,
    };
  }

  configureAlarmEngineIfAvailable();

  const nativeId = alarmIdToNativeId(alarm.id);
  if (!alarm.enabled) {
    await cancelAlarmSchedule(alarm.id);
    return { scheduled: false, reason: 'unsupported', nextTriggerAt: null };
  }

  const missing = new Set<AlarmPermissionKind>();
  try {
    const status = AlarmEngine.getStatus();
    if (status?.exactAlarmsAllowed === false) missing.add('exact');
    if (status?.notificationsAllowed === false) missing.add('notifications');
    if (status?.fullScreenAllowed === false) missing.add('fullScreen');
  } catch {
    // Ignore status read errors; scheduling may still work.
  }

  const nextTriggerAt = computeNextTriggerAt(alarm, now);
  if (!nextTriggerAt) {
    return {
      scheduled: false,
      reason: 'error',
      nextTriggerAt: null,
      missingPermissions: [...missing],
    };
  }

  const whenMs = new Date(nextTriggerAt).getTime();
  if (!Number.isFinite(whenMs) || whenMs <= Date.now()) {
    return {
      scheduled: false,
      reason: 'error',
      nextTriggerAt: null,
      missingPermissions: [...missing],
    };
  }

  try {
    // Scheduling with the same native id updates the existing PendingIntent in
    // place. The previous valid schedule therefore survives a failed
    // reschedule instead of being cancelled first.
    const mode = await AlarmEngine.scheduleAlarm(
      nativeId,
      whenMs,
      alarm.repeat_days,
      {
        label: alarm.label,
        sound: alarm.sound,
        vibration: alarm.vibration,
        snoozeOn: alarm.snooze_on,
        snoozeDurationMinutes: rules.alarms.snoozeDurationMinutes,
        snoozeCount: rules.alarms.snoozeCount,
        snoozesUsed: alarm.snoozes_used,
        missionType: alarm.mission_type,
        missionLevel: alarm.level,
        missionCount: alarm.count,
        missionText: missionTextFor(alarm),
      },
    );

    // An inexact schedule means exact alarms are unavailable even if the
    // status check did not report it (for example on some OEM builds).
    if (mode === 'inexact') missing.add('exact');

    if (missing.size > 0) {
      return {
        scheduled: true,
        mode,
        reason: 'permission',
        nextTriggerAt,
        missingPermissions: [...missing],
      };
    }

    return { scheduled: true, mode, nextTriggerAt };
  } catch (error) {
    console.error('Unable to schedule alarm:', error);
    // The alarm is not scheduled, so do not persist a next trigger that the
    // native engine does not actually have. syncAllAlarms retries later and
    // the previous native schedule, if any, is still in place.
    return {
      scheduled: false,
      reason: 'error',
      nextTriggerAt: null,
      missingPermissions: [...missing],
    };
  }
}

export async function saveAndSyncAlarm(
  alarm: Alarm,
): Promise<AlarmScheduleResult> {
  const nextTriggerAt = alarm.enabled ? computeNextTriggerAt(alarm) : null;
  const alarmToSave: Alarm = { ...alarm, next_trigger_at: nextTriggerAt };
  await saveAlarm(alarmToSave);
  const result = await syncAlarmSchedule(alarmToSave);

  if (result.nextTriggerAt !== alarmToSave.next_trigger_at) {
    const updated = {
      ...alarmToSave,
      next_trigger_at: result.nextTriggerAt ?? null,
    };
    await saveAlarm(updated);
  }

  if (!result.scheduled && alarm.enabled && isAndroidAlarmEngineAvailable()) {
    // Keep the saved row, but surface that scheduling was not confirmed.
    return result;
  }

  return {
    ...result,
    nextTriggerAt: result.nextTriggerAt ?? alarmToSave.next_trigger_at,
  };
}

/**
 * Cancels a native schedule before deleting the database row. Returns false
 * when the native cancellation failed, so the caller can keep the row instead
 * of leaving an orphan native alarm behind.
 */
export async function deleteAndCancelAlarm(id: string): Promise<boolean> {
  const cancelled = await cancelAlarmSchedule(id);
  if (!cancelled) return false;

  const { deleteAlarm } = await import('../data/repos/alarms');
  await deleteAlarm(id);
  return true;
}

async function persistChangedAlarms(
  before: Alarm[],
  after: Alarm[],
  changedIds: string[],
): Promise<void> {
  const changed = new Set(changedIds);

  for (const alarm of after) {
    if (!changed.has(alarm.id)) continue;

    const previous = before.find((item) => item.id === alarm.id);
    if (
      previous &&
      previous.next_trigger_at === alarm.next_trigger_at &&
      previous.snoozes_used === alarm.snoozes_used &&
      previous.enabled === alarm.enabled
    ) {
      continue;
    }

    await saveAlarm(alarm);
  }
}

// A one-time alarm is protected from consumption while it rings so the user
// can snooze or dismiss it. If the process was killed without stopping the
// service, the native marker can be stale; treat it as expired after this.
const RINGING_PROTECTION_MS = 2 * 60 * 60_000;

/**
 * Reconciles native snooze/dismiss events and the native schedule table with
 * SQLite. Native pending schedules are treated as the source of truth so a
 * pending snooze is never replaced by the next regular occurrence.
 */
export async function reconcileAlarmState(): Promise<void> {
  if (!isAndroidAlarmEngineAvailable()) return;

  let alarms = await listAlarms();
  const nativeEvents = AlarmEngine.readEvents();

  if (nativeEvents.length > 0) {
    const reconciled = reconcileAlarmEvents(alarms, nativeEvents);
    await persistChangedAlarms(alarms, reconciled.alarms, reconciled.changedIds);
    AlarmEngine.clearEvents();
    alarms = reconciled.alarms;
  }

  const schedules = AlarmEngine.readSchedules();

  let ringingNativeId: number | null = null;
  try {
    const status = AlarmEngine.getStatus();
    const ringingSince = typeof status?.ringingSince === 'number'
      ? status.ringingSince
      : 0;
    const stillRinging = ringingSince <= 0 ||
      Date.now() - ringingSince < RINGING_PROTECTION_MS;

    ringingNativeId = stillRinging &&
      typeof status?.ringingId === 'number' &&
      status.ringingId > 0
      ? status.ringingId
      : null;
  } catch {
    // Treat an unreadable status as "nothing ringing"; consumed alarms are
    // still disabled on the next reconciliation.
  }

  // A one-time alarm that already fired (or was missed while the device was
  // off) is marked consumed in the native store. Disable the database row but
  // keep it, so the user still sees the alarm and can turn it back on. An
  // alarm that is still ringing is left alone so snooze/dismiss can work.
  const consumed = applyConsumedStatus(alarms, schedules, ringingNativeId);
  await persistChangedAlarms(alarms, consumed.alarms, consumed.changedIds);
  alarms = consumed.alarms;

  const aligned = reconcileNativeSchedules(alarms, schedules);
  await persistChangedAlarms(alarms, aligned.alarms, aligned.changedIds);
  alarms = aligned.alarms;

  const scheduleById = new Map<number, NativeStoredAlarm>(
    schedules.map((schedule) => [schedule.id, schedule]),
  );

  for (const alarm of alarms) {
    const native = scheduleById.get(alarmIdToNativeId(alarm.id));

    if (!alarm.enabled) {
      if (native) await cancelAlarmSchedule(alarm.id);

      if (alarm.next_trigger_at !== null || alarm.snoozes_used !== 0) {
        await saveAlarm({
          ...alarm,
          next_trigger_at: null,
          snoozes_used: 0,
        });
      }
      continue;
    }

    // A native record flagged as failed is retried with its preserved config
    // so recovery works after both an app restart and a device reboot.
    if (native && native.scheduleFailed !== true) continue;

    const result = await syncAlarmSchedule(alarm);
    if (result.nextTriggerAt !== alarm.next_trigger_at) {
      await saveAlarm({
        ...alarm,
        next_trigger_at: result.nextTriggerAt ?? null,
      });
    }
  }

  for (const orphanId of findOrphanNativeIds(alarms, schedules)) {
    try {
      await AlarmEngine.cancelAlarm(orphanId);
    } catch (error) {
      console.error('Unable to cancel stale alarm schedule:', error);
    }
  }
}

let syncInFlight: Promise<void> | null = null;

export function syncAllAlarms(): Promise<void> {
  if (!isAndroidAlarmEngineAvailable()) return Promise.resolve();

  if (!syncInFlight) {
    syncInFlight = reconcileAlarmState()
      .catch((error: unknown) => {
        console.error('Unable to sync alarms:', error);
      })
      .finally(() => {
        syncInFlight = null;
      });
  }

  return syncInFlight;
}
