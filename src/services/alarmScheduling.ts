import { Platform } from 'react-native';

import { rules } from '../../config/rules';
import { alarmIdToNativeId, computeNextTriggerAt } from '../domain/alarmSchedule';
import { t } from '../text/t';
import type { Alarm } from '../data/repos/alarms';
import { listAlarms, saveAlarm } from '../data/repos/alarms';
import * as AlarmEngine from '../../modules/alarm-engine/src';

export type AlarmScheduleResult = {
  scheduled: boolean;
  reason?: 'unsupported' | 'permission' | 'error';
  mode?: 'exact' | 'inexact';
  nextTriggerAt?: string | null;
};

function isAndroidAlarmEngineAvailable(): boolean {
  return Platform.OS === 'android' && AlarmEngine.isAvailable();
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

export async function cancelAlarmSchedule(id: string): Promise<void> {
  if (!isAndroidAlarmEngineAvailable()) return;
  try {
    await AlarmEngine.cancelAlarm(alarmIdToNativeId(id));
  } catch (error) {
    console.error('Unable to cancel alarm schedule:', error);
  }
}

export async function syncAlarmSchedule(
  alarm: Alarm,
  now: Date = new Date(),
): Promise<AlarmScheduleResult> {
  if (!isAndroidAlarmEngineAvailable()) {
    return { scheduled: false, reason: 'unsupported', nextTriggerAt: alarm.next_trigger_at };
  }

  configureAlarmEngineIfAvailable();

  const nativeId = alarmIdToNativeId(alarm.id);
  if (!alarm.enabled) {
    await cancelAlarmSchedule(alarm.id);
    return { scheduled: false, reason: 'unsupported', nextTriggerAt: null };
  }

  let exactAllowed = true;
  try {
    const status = AlarmEngine.getStatus();
    exactAllowed = status?.exactAlarmsAllowed !== false;
  } catch {
    // ignore status read errors; scheduling may still work
  }

  const nextTriggerAt = computeNextTriggerAt(alarm, now);
  if (!nextTriggerAt) {
    await cancelAlarmSchedule(alarm.id);
    return { scheduled: false, reason: 'error', nextTriggerAt: null };
  }

  const whenMs = new Date(nextTriggerAt).getTime();
  if (!Number.isFinite(whenMs) || whenMs <= Date.now()) {
    await cancelAlarmSchedule(alarm.id);
    return { scheduled: false, reason: 'error', nextTriggerAt: null };
  }

  try {
    await AlarmEngine.cancelAlarm(nativeId);
    const mode = await AlarmEngine.scheduleAlarm(nativeId, whenMs, alarm.repeat_days);
    if (!exactAllowed || mode === 'inexact') {
      return { scheduled: true, mode, reason: 'permission', nextTriggerAt };
    }
    return { scheduled: true, mode, nextTriggerAt };
  } catch (error) {
    console.error('Unable to schedule alarm:', error);
    return { scheduled: false, reason: 'error', nextTriggerAt };
  }
}

export async function saveAndSyncAlarm(alarm: Alarm): Promise<AlarmScheduleResult> {
  const nextTriggerAt = alarm.enabled ? computeNextTriggerAt(alarm) : null;
  const alarmToSave: Alarm = { ...alarm, next_trigger_at: nextTriggerAt };
  await saveAlarm(alarmToSave);
  const result = await syncAlarmSchedule(alarmToSave);
  if (result.nextTriggerAt !== alarmToSave.next_trigger_at) {
    const updated = { ...alarmToSave, next_trigger_at: result.nextTriggerAt ?? null };
    await saveAlarm(updated);
    return result;
  }
  return result;
}

export async function deleteAndCancelAlarm(id: string): Promise<void> {
  await cancelAlarmSchedule(id);
  const { deleteAlarm } = await import('../data/repos/alarms');
  await deleteAlarm(id);
}

export async function syncAllAlarms(): Promise<void> {
  if (!isAndroidAlarmEngineAvailable()) return;
  configureAlarmEngineIfAvailable();
  try {
    const alarms = await listAlarms();
    for (const alarm of alarms) {
      const result = await syncAlarmSchedule(alarm);
      if (result.nextTriggerAt !== alarm.next_trigger_at) {
        await saveAlarm({ ...alarm, next_trigger_at: result.nextTriggerAt ?? null });
      }
    }
  } catch (error) {
    console.error('Unable to sync alarms:', error);
  }
}
