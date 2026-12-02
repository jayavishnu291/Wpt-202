import { Platform } from 'react-native';

import { rules } from '../../config/rules';
import { alarmIdToNativeId } from '../../src/domain/alarmSchedule';
import type { Alarm } from '../../src/data/repos/alarms';
import * as AlarmEngine from '../../modules/alarm-engine/src';
import {
  deleteAndCancelAlarm,
  getAlarmPermissionStatus,
  reconcileAlarmState,
  requestNotificationPermission,
  resetNotificationPromptState,
  saveAndSyncAlarm,
  supportsNativeScheduling,
  syncAlarmSchedule,
} from '../../src/services/alarmScheduling';

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 34 },
  Linking: { openSettings: jest.fn(async () => undefined) },
  PermissionsAndroid: {
    PERMISSIONS: {
      POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS',
    },
    RESULTS: {
      GRANTED: 'granted',
      DENIED: 'denied',
      NEVER_ASK_AGAIN: 'never_ask_again',
    },
    request: jest.fn(async () => 'granted'),
    check: jest.fn(async () => false),
  },
}));

jest.mock('../../modules/alarm-engine/src', () => ({
  isAvailable: jest.fn(() => true),
  configure: jest.fn(),
  getStatus: jest.fn(() => ({
    exactAlarmsAllowed: true,
    notificationsAllowed: true,
    fullScreenAllowed: true,
  })),
  openExactAlarmSettings: jest.fn(),
  openFullScreenSettings: jest.fn(),
  scheduleAlarm: jest.fn(async () => 'exact'),
  cancelAlarm: jest.fn(async () => true),
  snoozeAlarm: jest.fn(async () => true),
  dismissAlarm: jest.fn(async () => true),
  readEvents: jest.fn(() => []),
  clearEvents: jest.fn(),
  readSchedules: jest.fn(() => []),
}));

jest.mock('../../src/data/repos/alarms', () => ({
  listAlarms: jest.fn(async () => []),
  saveAlarm: jest.fn(async () => undefined),
  deleteAlarm: jest.fn(async () => undefined),
}));

const alarmRepo = jest.requireMock('../../src/data/repos/alarms') as {
  listAlarms: jest.Mock;
  saveAlarm: jest.Mock;
  deleteAlarm: jest.Mock;
};

const engine = jest.mocked(AlarmEngine);

const permissions = (
  jest.requireMock('react-native') as {
    PermissionsAndroid: { request: jest.Mock; check: jest.Mock };
  }
).PermissionsAndroid;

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
    next_trigger_at: null,
    skip_next: false,
    ...overrides,
  };
}

function lastSavedAlarm(): Alarm {
  const calls = alarmRepo.saveAlarm.mock.calls;
  return calls[calls.length - 1][0] as Alarm;
}

describe('alarm service ↔ native AlarmEngine integration', () => {
  beforeEach(() => {
    (Platform as unknown as { OS: string; Version: number }).OS = 'android';
    (Platform as unknown as { OS: string; Version: number }).Version = 34;
    permissions.request.mockReset();
    permissions.request.mockResolvedValue('granted');
    permissions.check.mockReset();
    permissions.check.mockResolvedValue(false);
    resetNotificationPromptState();

    engine.isAvailable.mockReturnValue(true);
    engine.getStatus.mockReturnValue({
      androidVersion: '15',
      sdk: 35,
      brand: 'test',
      model: 'test',
      exactAlarmsAllowed: true,
      notificationsAllowed: true,
      fullScreenAllowed: true,
      scheduled: [],
    });
    engine.scheduleAlarm.mockResolvedValue('exact');
    engine.cancelAlarm.mockResolvedValue(true);
    engine.readEvents.mockReturnValue([]);
    engine.readSchedules.mockReturnValue([]);

    alarmRepo.listAlarms.mockResolvedValue([]);
    alarmRepo.saveAlarm.mockResolvedValue(undefined);
    alarmRepo.deleteAlarm.mockResolvedValue(undefined);
  });

  it('only claims native scheduling support on Android with the module loaded', () => {
    expect(supportsNativeScheduling()).toBe(true);

    engine.isAvailable.mockReturnValue(false);
    expect(supportsNativeScheduling()).toBe(false);

    engine.isAvailable.mockReturnValue(true);
    (Platform as unknown as { OS: string }).OS = 'ios';
    expect(supportsNativeScheduling()).toBe(false);
  });

  it('passes sound, vibration, snooze and mission settings to the native engine', async () => {
    const scheduled = alarm({
      label: 'Gym',
      sound: 'birdsong',
      vibration: false,
      snooze_on: true,
      snoozes_used: 1,
      mission_type: 'shake',
      level: 3,
      count: null,
    });

    const result = await syncAlarmSchedule(scheduled);

    expect(result).toMatchObject({ scheduled: true, mode: 'exact' });
    expect(result.nextTriggerAt).not.toBeNull();
    expect(Date.parse(result.nextTriggerAt as string)).toBeGreaterThan(Date.now());

    const call = engine.scheduleAlarm.mock.calls[0];
    expect(call[0]).toBe(alarmIdToNativeId(scheduled.id));
    expect(call[1]).toBe(Date.parse(result.nextTriggerAt as string));
    expect(call[2]).toEqual([]);
    expect(call[3]).toMatchObject({
      label: 'Gym',
      sound: 'birdsong',
      vibration: false,
      snoozeOn: true,
      snoozeDurationMinutes: rules.alarms.snoozeDurationMinutes,
      snoozeCount: rules.alarms.snoozeCount,
      snoozesUsed: 1,
      missionType: 'shake',
      missionLevel: 3,
      missionCount: null,
    });
    expect(call[3].missionText).toEqual(expect.any(String));
    expect((call[3].missionText as string).length).toBeGreaterThan(0);
  });

  it('reports permission problems without claiming an exact alarm was set', async () => {
    engine.getStatus.mockReturnValue({
      androidVersion: '15',
      sdk: 35,
      brand: 'test',
      model: 'test',
      exactAlarmsAllowed: false,
      notificationsAllowed: true,
      fullScreenAllowed: true,
      scheduled: [],
    });
    engine.scheduleAlarm.mockResolvedValue('inexact');

    const result = await syncAlarmSchedule(alarm());

    expect(result).toMatchObject({
      scheduled: true,
      mode: 'inexact',
      reason: 'permission',
    });
  });

  it('reports a scheduling failure and does not persist a fake next trigger', async () => {
    engine.scheduleAlarm.mockRejectedValue(new Error('native failure'));

    const result = await syncAlarmSchedule(alarm());
    expect(result).toMatchObject({
      scheduled: false,
      reason: 'error',
      nextTriggerAt: null,
    });

    await saveAndSyncAlarm(alarm());
    expect(lastSavedAlarm().next_trigger_at).toBeNull();
  });

  it('keeps the previous native schedule when rescheduling fails', async () => {
    engine.scheduleAlarm.mockRejectedValue(new Error('native failure'));

    await syncAlarmSchedule(alarm({ next_trigger_at: '2026-05-20T07:00:00.000Z' }));

    expect(engine.scheduleAlarm).toHaveBeenCalled();
    // No pre-emptive cancel: the old PendingIntent/store entry stays valid.
    expect(engine.cancelAlarm).not.toHaveBeenCalled();
  });

  it('cancels the native alarm before deleting the database row', async () => {
    await expect(deleteAndCancelAlarm('alarm-1')).resolves.toBe(true);

    expect(engine.cancelAlarm).toHaveBeenCalledWith(
      alarmIdToNativeId('alarm-1'),
    );
    expect(alarmRepo.deleteAlarm).toHaveBeenCalledWith('alarm-1');
  });

  it('keeps the database row when native cancellation fails', async () => {
    engine.cancelAlarm.mockRejectedValue(new Error('cancel failed'));

    await expect(deleteAndCancelAlarm('alarm-1')).resolves.toBe(false);

    expect(engine.cancelAlarm).toHaveBeenCalled();
    expect(alarmRepo.deleteAlarm).not.toHaveBeenCalled();
  });

  it('keeps the database row when native cancellation reports failure', async () => {
    engine.cancelAlarm.mockResolvedValue(false);

    await expect(deleteAndCancelAlarm('alarm-1')).resolves.toBe(false);

    expect(alarmRepo.deleteAlarm).not.toHaveBeenCalled();
  });

  it('cancels the native alarm when an alarm is disabled', async () => {
    const disabled = alarm({ enabled: false });

    const result = await syncAlarmSchedule(disabled);

    expect(result.scheduled).toBe(false);
    expect(engine.scheduleAlarm).not.toHaveBeenCalled();
    expect(engine.cancelAlarm).toHaveBeenCalledWith(
      alarmIdToNativeId(disabled.id),
    );
  });

  it('maps native permission status to the UI model', () => {
    engine.getStatus.mockReturnValue({
      androidVersion: '15',
      sdk: 35,
      brand: 'test',
      model: 'test',
      exactAlarmsAllowed: false,
      notificationsAllowed: false,
      fullScreenAllowed: false,
      scheduled: [],
    });

    expect(getAlarmPermissionStatus()).toEqual({
      exactAlarms: false,
      notifications: false,
      fullScreen: false,
    });
  });

  it('preserves a pending native snooze instead of rescheduling the regular alarm', async () => {
    const snoozed = alarm();
    const nextAt = Date.now() + 5 * 60_000;

    alarmRepo.listAlarms.mockResolvedValue([snoozed]);
    engine.readSchedules.mockReturnValue([
      {
        id: alarmIdToNativeId(snoozed.id),
        at: nextAt,
        repeatDays: [],
        snoozesUsed: 1,
      },
    ]);

    await reconcileAlarmState();

    expect(engine.scheduleAlarm).not.toHaveBeenCalled();
    expect(alarmRepo.saveAlarm).toHaveBeenCalled();
    expect(lastSavedAlarm()).toMatchObject({
      id: snoozed.id,
      snoozes_used: 1,
      next_trigger_at: new Date(nextAt).toISOString(),
    });
  });

  it('applies native snooze events to SQLite and clears the native queue', async () => {
    const snoozed = alarm();
    const nextAt = Date.now() + 5 * 60_000;

    alarmRepo.listAlarms.mockResolvedValue([snoozed]);
    engine.readEvents.mockReturnValue([
      {
        at: Date.now(),
        type: 'snoozed',
        alarmId: alarmIdToNativeId(snoozed.id),
        payload: { nextAt, snoozesUsed: 1 },
      },
    ]);
    engine.readSchedules.mockReturnValue([
      {
        id: alarmIdToNativeId(snoozed.id),
        at: nextAt,
        repeatDays: [],
        snoozesUsed: 1,
      },
    ]);

    await reconcileAlarmState();

    expect(lastSavedAlarm()).toMatchObject({
      snoozes_used: 1,
      next_trigger_at: new Date(nextAt).toISOString(),
    });
    expect(engine.clearEvents).toHaveBeenCalled();
  });

  it('cancels native schedules for disabled alarms and stale orphan ids', async () => {
    const disabled = alarm({ enabled: false, next_trigger_at: null });

    alarmRepo.listAlarms.mockResolvedValue([disabled]);
    engine.readSchedules.mockReturnValue([
      { id: alarmIdToNativeId(disabled.id), at: Date.now() + 60_000, repeatDays: [] },
      { id: 1001, at: Date.now() + 60_000, repeatDays: [] },
      { id: 999999, at: Date.now() + 60_000, repeatDays: [] },
    ]);

    await reconcileAlarmState();

    const cancelledIds = engine.cancelAlarm.mock.calls.map((call) => call[0]);
    expect(cancelledIds).toContain(alarmIdToNativeId(disabled.id));
    expect(cancelledIds).toContain(999999);
    expect(cancelledIds).not.toContain(1001);
  });

  it('disables a consumed one-time alarm but keeps its database row', async () => {
    const fired = alarm({
      next_trigger_at: '2026-05-20T07:00:00.000Z',
    });

    alarmRepo.listAlarms.mockResolvedValue([fired]);
    engine.readSchedules.mockReturnValue([
      {
        id: alarmIdToNativeId(fired.id),
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [],
        consumed: true,
        snoozesUsed: 0,
      },
    ]);

    await reconcileAlarmState();

    expect(lastSavedAlarm()).toMatchObject({
      id: fired.id,
      enabled: false,
      snoozes_used: 0,
      next_trigger_at: null,
    });
    expect(alarmRepo.deleteAlarm).not.toHaveBeenCalled();
    // The consumed native entry is no longer needed once SQLite is disabled.
    expect(engine.cancelAlarm).toHaveBeenCalledWith(alarmIdToNativeId(fired.id));
    expect(engine.scheduleAlarm).not.toHaveBeenCalled();
  });

  it('keeps a one-time alarm enabled while a snooze is pending', async () => {
    const snoozed = alarm();
    const snoozeAt = Date.now() + 5 * 60_000;

    alarmRepo.listAlarms.mockResolvedValue([snoozed]);
    engine.readSchedules.mockReturnValue([
      {
        id: alarmIdToNativeId(snoozed.id),
        at: snoozeAt,
        repeatDays: [],
        consumed: false,
        snoozesUsed: 1,
      },
    ]);

    await reconcileAlarmState();

    expect(lastSavedAlarm()).toMatchObject({
      id: snoozed.id,
      enabled: true,
      snoozes_used: 1,
      next_trigger_at: new Date(snoozeAt).toISOString(),
    });
    expect(engine.cancelAlarm).not.toHaveBeenCalled();
    expect(engine.scheduleAlarm).not.toHaveBeenCalled();
  });

  it('does not consume a repeating alarm from a one-time native record', async () => {
    const repeating = alarm({ repeat_days: [1, 3] });

    alarmRepo.listAlarms.mockResolvedValue([repeating]);
    engine.readSchedules.mockReturnValue([
      {
        id: alarmIdToNativeId(repeating.id),
        at: Date.now() + 60_000,
        repeatDays: [1, 3],
        consumed: true,
        snoozesUsed: 0,
      },
    ]);

    await reconcileAlarmState();

    const saved = alarmRepo.saveAlarm.mock.calls.at(-1)?.[0] as Alarm;
    expect(saved.enabled).toBe(true);
  });

  it('keeps a consumed one-time alarm enabled while it is ringing', async () => {
    const fired = alarm();
    const nativeId = alarmIdToNativeId(fired.id);

    alarmRepo.listAlarms.mockResolvedValue([fired]);
    engine.getStatus.mockReturnValue({
      androidVersion: '15',
      sdk: 35,
      brand: 'test',
      model: 'test',
      exactAlarmsAllowed: true,
      notificationsAllowed: true,
      fullScreenAllowed: true,
      ringingId: nativeId,
      scheduled: [],
    });
    engine.readSchedules.mockReturnValue([
      {
        id: nativeId,
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [],
        consumed: true,
        snoozesUsed: 0,
      },
    ]);

    await reconcileAlarmState();

    expect(lastSavedAlarm().enabled).toBe(true);
    expect(engine.cancelAlarm).not.toHaveBeenCalled();
  });

  it('disables a consumed alarm when its ringing marker is stale', async () => {
    const fired = alarm();
    const nativeId = alarmIdToNativeId(fired.id);

    alarmRepo.listAlarms.mockResolvedValue([fired]);
    engine.getStatus.mockReturnValue({
      androidVersion: '15',
      sdk: 35,
      brand: 'test',
      model: 'test',
      exactAlarmsAllowed: true,
      notificationsAllowed: true,
      fullScreenAllowed: true,
      ringingId: nativeId,
      ringingSince: Date.now() - 3 * 60 * 60_000,
      scheduled: [],
    });
    engine.readSchedules.mockReturnValue([
      {
        id: nativeId,
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [],
        consumed: true,
        snoozesUsed: 0,
      },
    ]);

    await reconcileAlarmState();

    expect(lastSavedAlarm()).toMatchObject({
      enabled: false,
      next_trigger_at: null,
    });
    expect(engine.cancelAlarm).toHaveBeenCalledWith(nativeId);
  });

  it('retries a native schedule flagged as failed without duplicating the alarm', async () => {
    const repeating = alarm({ repeat_days: [1, 3] });
    const nativeId = alarmIdToNativeId(repeating.id);

    alarmRepo.listAlarms.mockResolvedValue([repeating]);
    engine.readSchedules.mockReturnValue([
      {
        id: nativeId,
        at: Date.parse('2026-05-20T07:00:00.000Z'),
        repeatDays: [1, 3],
        consumed: false,
        scheduleFailed: true,
      },
    ]);

    await reconcileAlarmState();

    expect(engine.scheduleAlarm).toHaveBeenCalledTimes(1);
    expect(engine.scheduleAlarm.mock.calls[0][0]).toBe(nativeId);
    expect(lastSavedAlarm().next_trigger_at).not.toBeNull();
  });

  it('does not call the native engine off Android', async () => {
    (Platform as unknown as { OS: string }).OS = 'ios';

    const result = await syncAlarmSchedule(alarm());
    await reconcileAlarmState();

    expect(result).toMatchObject({ scheduled: false, reason: 'unsupported' });
    expect(engine.scheduleAlarm).not.toHaveBeenCalled();
    expect(engine.cancelAlarm).not.toHaveBeenCalled();
  });

  it('requests the Android 13+ notification permission for ringing alarms', async () => {
    await expect(requestNotificationPermission()).resolves.toBe(true);

    expect(permissions.request).toHaveBeenCalledWith(
      'android.permission.POST_NOTIFICATIONS',
    );
  });

  it('reports a denied notification permission', async () => {
    permissions.request.mockResolvedValue('denied');

    await expect(requestNotificationPermission()).resolves.toBe(false);
    expect(permissions.request).toHaveBeenCalledTimes(1);
  });

  it('does not prompt again in the same session after denial', async () => {
    permissions.request.mockResolvedValue('never_ask_again');

    await expect(requestNotificationPermission()).resolves.toBe(false);
    await expect(requestNotificationPermission()).resolves.toBe(false);

    expect(permissions.request).toHaveBeenCalledTimes(1);
  });

  it('skips the prompt when notification permission is already granted', async () => {
    permissions.check.mockResolvedValue(true);

    await expect(requestNotificationPermission()).resolves.toBe(true);

    expect(permissions.request).not.toHaveBeenCalled();
  });

  it('skips the notification prompt before Android 13', async () => {
    (Platform as unknown as { OS: string; Version: number }).Version = 32;

    await expect(requestNotificationPermission()).resolves.toBe(true);
    expect(permissions.request).not.toHaveBeenCalled();
  });

  it('does not prompt for notifications when the native engine is unavailable', async () => {
    engine.isAvailable.mockReturnValue(false);

    await expect(requestNotificationPermission()).resolves.toBe(false);
    expect(permissions.request).not.toHaveBeenCalled();
  });
});
