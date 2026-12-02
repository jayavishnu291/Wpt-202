import type { Alarm } from '../../src/data/repos/alarms';
import {
  applyConsumedStatus,
  buildNativeIdIndex,
  findOrphanNativeIds,
  reconcileAlarmEvents,
  reconcileNativeSchedules,
  type NativeAlarmEvent,
  type NativeStoredAlarm,
} from '../../src/domain/alarmLifecycle';
import { alarmIdToNativeId } from '../../src/domain/alarmSchedule';

function alarm(overrides: Partial<Alarm> = {}): Alarm {
  return {
    id: 'alarm-1',
    time: '07:00',
    repeat_days: [],
    label: 'Wake up',
    enabled: true,
    mission_type: 'math',
    level: 2,
    count: 2,
    sound: 'morning-bell',
    vibration: true,
    snooze_on: true,
    snoozes_used: 0,
    next_trigger_at: '2026-05-20T07:00:00.000Z',
    skip_next: false,
    ...overrides,
  };
}

function event(
  type: string,
  alarmId: number,
  at: number,
  payload: Record<string, unknown> = {},
): NativeAlarmEvent {
  return { type, alarmId, at, payload };
}

describe('alarm lifecycle reconciliation', () => {
  it('maps database alarms to stable native ids without duplicate entries', () => {
    const index = buildNativeIdIndex([
      alarm({ id: 'alarm-1' }),
      alarm({ id: 'alarm-2' }),
    ]);

    expect(index.get(alarmIdToNativeId('alarm-1'))).toBe(0);
    expect(index.get(alarmIdToNativeId('alarm-2'))).toBe(1);
    expect(index.size).toBe(2);
  });

  it('applies a snooze event as an absolute snapshot', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const nextAt = Date.parse('2026-05-20T07:05:00.000Z');
    const once = reconcileAlarmEvents(
      [alarm()],
      [event('snoozed', nativeId, nextAt, {
        nextAt,
        snoozesUsed: 1,
      })],
    );
    const twice = reconcileAlarmEvents(
      once.alarms,
      [event('snoozed', nativeId, nextAt, {
        nextAt,
        snoozesUsed: 1,
      })],
    );

    expect(once.alarms[0]?.snoozes_used).toBe(1);
    expect(once.alarms[0]?.next_trigger_at).toBe(
      '2026-05-20T07:05:00.000Z',
    );
    expect(once.alarms[0]?.enabled).toBe(true);
    expect(twice.alarms).toEqual(once.alarms);
    expect(twice.changed).toBe(false);
  });

  it('disables a one-time alarm when it is dismissed', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = reconcileAlarmEvents(
      [alarm({ snoozes_used: 2 })],
      [event('dismissed', nativeId, Date.now(), { repeat: false })],
    );

    expect(result.alarms[0]).toEqual(expect.objectContaining({
      enabled: false,
      snoozes_used: 0,
      next_trigger_at: null,
    }));
  });

  it('keeps a repeating alarm enabled with a fresh next trigger after dismiss', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const dismissedAt = Date.parse('2026-05-20T07:00:00.000Z');
    const result = reconcileAlarmEvents(
      [alarm({ repeat_days: [3], snoozes_used: 2 })],
      [event('dismissed', nativeId, dismissedAt, { repeat: true })],
    );

    const nextTrigger = result.alarms[0]?.next_trigger_at;
    expect(result.alarms[0]?.enabled).toBe(true);
    expect(result.alarms[0]?.snoozes_used).toBe(0);
    expect(nextTrigger).not.toBeNull();
    expect(Date.parse(nextTrigger as string)).toBeGreaterThan(dismissedAt);
  });

  it('ignores events for alarms that are not in the database', () => {
    const result = reconcileAlarmEvents(
      [alarm()],
      [event('snoozed', 123456, Date.now(), {
        nextAt: Date.now() + 60_000,
        snoozesUsed: 1,
      })],
    );

    expect(result.alarms).toEqual([alarm()]);
    expect(result.changed).toBe(false);
  });

  it('aligns database trigger metadata with native schedules', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const schedules: NativeStoredAlarm[] = [{
      id: nativeId,
      at: Date.parse('2026-05-21T07:00:00.000Z'),
      repeatDays: [],
      snoozesUsed: 1,
    }];

    const result = reconcileNativeSchedules([alarm()], schedules);

    expect(result.changed).toBe(true);
    expect(result.alarms[0]?.next_trigger_at).toBe(
      '2026-05-21T07:00:00.000Z',
    );
    expect(result.alarms[0]?.snoozes_used).toBe(1);
  });

  it('does not resurrect a disabled alarm from a native schedule', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const schedules: NativeStoredAlarm[] = [{
      id: nativeId,
      at: Date.parse('2026-05-21T07:00:00.000Z'),
      repeatDays: [],
      snoozesUsed: 1,
    }];

    const result = reconcileNativeSchedules(
      [alarm({ enabled: false })],
      schedules,
    );

    expect(result.changed).toBe(false);
    expect(result.alarms[0]?.enabled).toBe(false);
  });

  it('disables a consumed one-time alarm and keeps the database row', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = applyConsumedStatus([alarm({ snoozes_used: 1 })], [{
      id: nativeId,
      at: Date.parse('2026-05-20T07:00:00.000Z'),
      repeatDays: [],
      consumed: true,
    }]);

    expect(result.changed).toBe(true);
    expect(result.changedIds).toEqual(['alarm-1']);
    expect(result.alarms).toHaveLength(1);
    expect(result.alarms[0]).toEqual(expect.objectContaining({
      id: 'alarm-1',
      enabled: false,
      snoozes_used: 0,
      next_trigger_at: null,
    }));
  });

  it('keeps a consumed alarm alive while it is still ringing', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = applyConsumedStatus(
      [alarm()],
      [{
        id: nativeId,
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [],
        consumed: true,
      }],
      nativeId,
    );

    expect(result.changed).toBe(false);
    expect(result.alarms[0]?.enabled).toBe(true);
  });

  it('never consumes a repeating alarm', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = applyConsumedStatus(
      [alarm({ repeat_days: [1, 4] })],
      [{
        id: nativeId,
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [1, 4],
        consumed: true,
      }],
    );

    expect(result.changed).toBe(false);
    expect(result.alarms[0]?.enabled).toBe(true);
  });

  it('keeps a snoozed alarm enabled because snooze clears consumed', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = applyConsumedStatus([alarm()], [{
      id: nativeId,
      at: Date.parse('2026-05-20T07:05:00.000Z'),
      repeatDays: [],
      consumed: false,
      snoozesUsed: 1,
      originalAt: Date.parse('2026-05-20T07:00:00.000Z'),
    }]);

    expect(result.changed).toBe(false);
    expect(result.alarms[0]?.enabled).toBe(true);
    expect(result.alarms[0]?.snoozes_used).toBe(0);
  });

  it('is idempotent for an already disabled alarm', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = applyConsumedStatus(
      [alarm({ enabled: false, next_trigger_at: null, snoozes_used: 0 })],
      [{
        id: nativeId,
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [],
        consumed: true,
      }],
    );

    expect(result.changed).toBe(false);
    expect(result.changedIds).toEqual([]);
  });

  it('clears a stale trigger when native reports a scheduling failure', () => {
    const nativeId = alarmIdToNativeId('alarm-1');
    const result = reconcileAlarmEvents(
      [alarm({ repeat_days: [1, 4], next_trigger_at: '2026-05-20T07:00:00.000Z' })],
      [event('schedule_failed', nativeId, Date.now(), {
        phase: 'fire',
        detail: 'IllegalStateException',
      })],
    );

    expect(result.changed).toBe(true);
    expect(result.alarms[0]?.enabled).toBe(true);
    expect(result.alarms[0]?.next_trigger_at).toBeNull();
    expect(result.alarms[0]?.repeat_days).toEqual([1, 4]);
  });

  it('finds stale native schedules but ignores the development test alarm', () => {
    const knownId = alarmIdToNativeId('alarm-1');
    const schedules: NativeStoredAlarm[] = [
      { id: knownId, at: Date.now(), repeatDays: [] },
      { id: 1001, at: Date.now(), repeatDays: [] },
      { id: 999999, at: Date.now(), repeatDays: [] },
    ];

    expect(findOrphanNativeIds([alarm()], schedules)).toEqual([999999]);
    expect(findOrphanNativeIds([alarm()], schedules, []))
      .toEqual([1001, 999999]);
  });
});
