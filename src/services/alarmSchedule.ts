import {
  listAlarms,
  saveAlarm as saveAlarmRecord,
} from '../data/repos/alarms';
import { Platform } from 'react-native';
import * as AlarmEngine from '../../modules/alarm-engine/src';
import type { Alarm } from '../data/repos/alarms';

export function calculateNextAlarmTime(
  time: string,
  repeatDays: number[],
  now: Date = new Date(),
): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error('Invalid alarm time');
  }

  if (
    repeatDays.some(
      day => !Number.isInteger(day) || day < 0 || day > 6,
    )
  ) {
    throw new Error('Invalid repeat day');
  }

  const [hours, minutes] = time.split(':').map(Number);

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);

    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);

    if (candidate.getTime() <= now.getTime()) {
      continue;
    }

    if (
      repeatDays.length === 0 ||
      repeatDays.includes(candidate.getDay())
    ) {
      return candidate.getTime();
    }
  }

  throw new Error('Unable to calculate next alarm');
}

export async function syncNativeAlarm(
  alarm: Alarm,
): Promise<string | null | undefined> {
  if (Platform.OS !== 'android') {
    return undefined;
  }

  if (!AlarmEngine.isAvailable()) {
    throw new Error('Native alarm engine unavailable');
  }

  if (!alarm.enabled) {
    await AlarmEngine.cancelAlarm(alarm.id);
    return null;
  }

  const triggerTime = calculateNextAlarmTime(
    alarm.time,
    alarm.repeat_days,
  );

  await AlarmEngine.scheduleAlarm(
    alarm.id,
    triggerTime,
    alarm.time,
    alarm.repeat_days,
  );

  return new Date(triggerTime).toISOString();
}

export async function removeNativeAlarm(
  id: string,
): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  if (!AlarmEngine.isAvailable()) {
    throw new Error('Native alarm engine unavailable');
  }

  await AlarmEngine.cancelAlarm(id);
}
export async function reconcileNativeAlarms(): Promise<void> {
  if (Platform.OS !== 'android' || !AlarmEngine.isAvailable()) {
    return;
  }

  const alarms = await listAlarms();

  for (const alarm of alarms) {
    if (!alarm.enabled) {
      continue;
    }

    const state = AlarmEngine.getRecoveryState(alarm.id);

    if (!state) {
      continue;
    }

    if (state.nextTriggerAt === null) {
      if (
        alarm.repeat_days.length === 0 &&
        state.missedAt !== null &&
        alarm.next_trigger_at !== null &&
        Date.parse(alarm.next_trigger_at) === state.missedAt
      ) {
        await saveAlarmRecord({
          ...alarm,
          enabled: false,
          next_trigger_at: null,
        });
      }

      continue;
    }

    if (state.nextTriggerAt <= Date.now()) {
      continue;
    }

    const nextTrigger = new Date(
      state.nextTriggerAt,
    ).toISOString();

    if (alarm.next_trigger_at !== nextTrigger) {
      await saveAlarmRecord({
        ...alarm,
        next_trigger_at: nextTrigger,
      });
    }
  }
}