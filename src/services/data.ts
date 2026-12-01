import {
  saveAlarm as saveAlarmRecord,
  deleteAlarm as deleteAlarmRecord,
  listAlarms as listAlarmRecords,
} from '../data/repos/alarms';

import type { Alarm } from '../data/repos/alarms';
import type { DatabaseAdapter } from '../data/db/adapter';

import {
  deleteAllData as resetDatabase,
} from '../data/db/reset';

import {
  syncNativeAlarm,
  removeNativeAlarm,
} from './alarmSchedule';

export { listAlarms } from '../data/repos/alarms';

export async function saveAlarm(
  alarm: Alarm,
): Promise<void> {
  await saveAlarmRecord(alarm);

  const nextTrigger = await syncNativeAlarm(alarm);

  if (
    nextTrigger !== undefined &&
    nextTrigger !== alarm.next_trigger_at
  ) {
    await saveAlarmRecord({
      ...alarm,
      next_trigger_at: nextTrigger,
    });
  }
}

export async function deleteAlarm(
  id: string,
): Promise<void> {
  await removeNativeAlarm(id);
  await deleteAlarmRecord(id);
}

export async function deleteAllData(
  database?: DatabaseAdapter,
): Promise<void> {
  const alarms = await listAlarmRecords(database);

  for (const alarm of alarms) {
    await removeNativeAlarm(alarm.id);
  }

  await resetDatabase(database);
}

export type { Alarm } from '../data/repos/alarms';
export { listHistory } from '../data/repos/history';
export type { HistoryEntry } from '../data/repos/history';

export {
  getSettings,
  saveSettings,
} from '../data/repos/settings';

export type { AppSettings } from '../data/repos/settings';
export { getDatabase } from '../data/db';