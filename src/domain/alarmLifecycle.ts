import { alarmIdToNativeId, computeNextTriggerAt } from './alarmSchedule';

export interface LifecycleAlarm {
  id: string;
  time: string;
  repeat_days: number[];
  enabled: boolean;
  snoozes_used: number;
  next_trigger_at: string | null;
}

export interface NativeAlarmEvent {
  at: number;
  type: string;
  alarmId: number;
  payload?: Record<string, unknown> | null;
}

export interface NativeStoredAlarm {
  id: number;
  scheduleFailed?: boolean;
  at: number;
  repeatDays: number[];
  snoozesUsed?: number;
  originalAt?: number | null;
  consumed?: boolean;
  label?: string;
  sound?: string | null;
  vibration?: boolean;
  snoozeOn?: boolean;
  snoozeDurationMinutes?: number;
  snoozeCount?: number;
  missionType?: string | null;
  missionLevel?: number | null;
  missionCount?: number | null;
  missionText?: string | null;
}

export interface AlarmReconciliation<T extends LifecycleAlarm = LifecycleAlarm> {
  alarms: T[];
  changed: boolean;
  changedIds: string[];
}

function payloadNumber(
  payload: Record<string, unknown> | null | undefined,
  key: string,
): number | null {
  const value = payload?.[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : null;
}

export function epochMsToTriggerIso(ms: number): string | null {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return new Date(ms).toISOString();
}

/**
 * Maps a native alarm id back to the index of the matching database alarm.
 * The native id is a stable hash of the string id, so no reverse table is
 * needed. Collisions keep the first alarm to avoid updating two rows.
 */
export function buildNativeIdIndex(
  alarms: LifecycleAlarm[],
): Map<number, number> {
  const index = new Map<number, number>();

  alarms.forEach((alarm, position) => {
    const nativeId = alarmIdToNativeId(alarm.id);
    if (!index.has(nativeId)) index.set(nativeId, position);
  });

  return index;
}

/**
 * Applies native snooze/dismiss events to database alarms. Events are
 * absolute state snapshots, so applying the same event twice is harmless.
 */
export function reconcileAlarmEvents<T extends LifecycleAlarm>(
  alarms: T[],
  events: NativeAlarmEvent[],
): AlarmReconciliation<T> {
  const index = buildNativeIdIndex(alarms);
  const next = alarms.map((alarm) => ({
    ...alarm,
    repeat_days: [...alarm.repeat_days],
  }));
  const changedIds = new Set<string>();

  const ordered = events
    .filter((event) =>
      event !== null &&
      typeof event === 'object' &&
      Number.isFinite(event.at) &&
      Number.isFinite(event.alarmId) &&
      typeof event.type === 'string',
    )
    .slice()
    .sort((left, right) => left.at - right.at);

  for (const event of ordered) {
    const position = index.get(event.alarmId);
    if (position === undefined) continue;

    const current = next[position];
    if (!current) continue;

    if (event.type === 'snoozed') {
      const nextAt = payloadNumber(event.payload, 'nextAt');
      const snoozesUsed = payloadNumber(event.payload, 'snoozesUsed');
      const nextTriggerAt = nextAt === null
        ? current.next_trigger_at
        : epochMsToTriggerIso(nextAt);
      const used = snoozesUsed === null
        ? current.snoozes_used + 1
        : Math.max(0, Math.trunc(snoozesUsed));

      if (
        nextTriggerAt !== current.next_trigger_at ||
        used !== current.snoozes_used ||
        !current.enabled
      ) {
        next[position] = {
          ...current,
          enabled: true,
          snoozes_used: used,
          next_trigger_at: nextTriggerAt,
        };
        changedIds.add(current.id);
      }
      continue;
    }

    if (event.type === 'schedule_failed') {
      // Native could not schedule the next occurrence. Keep the row enabled but
      // clear the stale trigger so a later sync retries it.
      const updated = {
        ...current,
        next_trigger_at: null,
      };
      if (updated.next_trigger_at !== current.next_trigger_at) {
        next[position] = updated;
        changedIds.add(current.id);
      }
      continue;
    }

    if (event.type === 'dismissed') {
      const payloadRepeat = event.payload?.repeat;
      const repeats = typeof payloadRepeat === 'boolean'
        ? payloadRepeat
        : current.repeat_days.length > 0;

      let updated: T;

      if (repeats && current.repeat_days.length > 0) {
        const nextTriggerAt = computeNextTriggerAt(
          current,
          new Date(event.at),
        );

        updated = {
          ...current,
          enabled: true,
          snoozes_used: 0,
          next_trigger_at: nextTriggerAt,
        };
      } else {
        updated = {
          ...current,
          enabled: false,
          snoozes_used: 0,
          next_trigger_at: null,
        };
      }

      if (
        updated.enabled !== current.enabled ||
        updated.snoozes_used !== current.snoozes_used ||
        updated.next_trigger_at !== current.next_trigger_at
      ) {
        next[position] = updated;
        changedIds.add(current.id);
      }
    }
  }

  return {
    alarms: next,
    changed: changedIds.size > 0,
    changedIds: [...changedIds],
  };
}

/**
 * Aligns database trigger metadata with the alarms the native engine still
 * has scheduled. This keeps the database correct even if an event was lost.
 */
export function reconcileNativeSchedules<T extends LifecycleAlarm>(
  alarms: T[],
  schedules: NativeStoredAlarm[],
): AlarmReconciliation<T> {
  const byNativeId = new Map<number, NativeStoredAlarm>();

  for (const schedule of schedules) {
    if (
      Number.isFinite(schedule.id) &&
      schedule.id > 0 &&
      !byNativeId.has(schedule.id)
    ) {
      byNativeId.set(schedule.id, schedule);
    }
  }

  const changedIds = new Set<string>();

  const next = alarms.map((alarm) => {
    if (!alarm.enabled) return alarm;

    const schedule = byNativeId.get(alarmIdToNativeId(alarm.id));
    if (!schedule) return alarm;

    const nextTriggerAt = schedule.scheduleFailed === true
      ? null
      : epochMsToTriggerIso(schedule.at);
    if (nextTriggerAt === null) return alarm;

    const snoozesUsed = typeof schedule.snoozesUsed === 'number' &&
      Number.isFinite(schedule.snoozesUsed)
      ? Math.max(0, Math.trunc(schedule.snoozesUsed))
      : alarm.snoozes_used;

    if (
      nextTriggerAt === alarm.next_trigger_at &&
      snoozesUsed === alarm.snoozes_used
    ) {
      return alarm;
    }

    changedIds.add(alarm.id);
    return {
      ...alarm,
      next_trigger_at: nextTriggerAt,
      snoozes_used: snoozesUsed,
    };
  });

  return {
    alarms: next,
    changed: changedIds.size > 0,
    changedIds: [...changedIds],
  };
}

/**
 * Disables database alarms whose one-time native occurrence was consumed
 * (fired or missed). The row is kept so the user can see and edit the alarm;
 * only its live state is cleared. Snooze state is separate: a pending snooze
 * clears the native consumed flag, so it never disables an alarm.
 */
export function applyConsumedStatus<T extends LifecycleAlarm>(
  alarms: T[],
  schedules: NativeStoredAlarm[],
  ringingNativeId: number | null = null,
): AlarmReconciliation<T> {
  const consumedIds = new Set<number>();

  for (const schedule of schedules) {
    // While the alarm is still ringing the user must be able to snooze or
    // dismiss it, so keep its record alive until ringing stops.
    if (ringingNativeId !== null && schedule.id === ringingNativeId) continue;

    if (
      schedule.consumed === true &&
      Number.isFinite(schedule.id) &&
      schedule.id > 0 &&
      (schedule.repeatDays?.length ?? 0) === 0
    ) {
      consumedIds.add(schedule.id);
    }
  }

  if (consumedIds.size === 0) {
    return { alarms, changed: false, changedIds: [] };
  }

  const changedIds: string[] = [];

  const next = alarms.map((alarm) => {
    if (!alarm.enabled) return alarm;
    if (!consumedIds.has(alarmIdToNativeId(alarm.id))) return alarm;

    changedIds.push(alarm.id);
    return {
      ...alarm,
      enabled: false,
      snoozes_used: 0,
      next_trigger_at: null,
    };
  });

  return {
    alarms: next,
    changed: changedIds.length > 0,
    changedIds,
  };
}

/**
 * Native schedules with no matching database alarm are stale and should be
 * cancelled. The development test alarm uses a fixed id and is ignored.
 */
export function findOrphanNativeIds(
  alarms: LifecycleAlarm[],
  schedules: NativeStoredAlarm[],
  ignoredNativeIds: number[] = [1001],
): number[] {
  const known = new Set(alarms.map((alarm) => alarmIdToNativeId(alarm.id)));
  const ignored = new Set(ignoredNativeIds);
  const orphans = new Set<number>();

  for (const schedule of schedules) {
    if (!Number.isFinite(schedule.id) || schedule.id <= 0) continue;
    if (known.has(schedule.id) || ignored.has(schedule.id)) continue;
    orphans.add(schedule.id);
  }

  return [...orphans];
}
