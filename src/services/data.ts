import {
  saveAlarm as saveAlarmRecord,
  deleteAlarm as deleteAlarmRecord,
} from '../data/repos/alarms';

import type { Alarm } from '../data/repos/alarms';

import {
  syncNativeAlarm,
  removeNativeAlarm,
} from './alarmSchedule';

export { listAlarms } from '../data/repos/alarms';

export async function saveAlarm(
  alarm: Alarm,
): Promise<void> {
  await saveAlarmRecord(alarm);
  await syncNativeAlarm(alarm);
}

export async function deleteAlarm(
  id: string,
): Promise<void> {
  await removeNativeAlarm(id);
  await deleteAlarmRecord(id);
}
export type { Alarm } from '../data/repos/alarms';
export { listHistory } from '../data/repos/history';
export type { HistoryEntry } from '../data/repos/history';
export {
  getSettings,
  saveSettings,
} from '../data/repos/settings';
export type { AppSettings } from '../data/repos/settings';
export { deleteAllData } from '../data/db/reset';
export { getDatabase } from '../data/db';
