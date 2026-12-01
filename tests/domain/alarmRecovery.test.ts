import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import * as AlarmEngine from '../../modules/alarm-engine/src';
import { listAlarms, saveAlarm } from '../../src/data/repos/alarms';
import type { Alarm } from '../../src/data/repos/alarms';
import { reconcileNativeAlarms } from '../../src/services/alarmSchedule';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('../../modules/alarm-engine/src', () => ({
  isAvailable: jest.fn(),
  getRecoveryState: jest.fn(),
}));

jest.mock('../../src/data/repos/alarms', () => ({
  listAlarms: jest.fn(),
  saveAlarm: jest.fn(),
}));

const alarm: Alarm = {
  id: 'alarm-1',
  time: '07:00',
  repeat_days: [1, 2, 3, 4, 5],
  label: 'Morning alarm',
  enabled: true,
  mission_type: 'math',
  level: 2,
  count: 5,
  sound: 'morning-bell',
  vibration: true,
  snooze_on: false,
  snoozes_used: 0,
  next_trigger_at: null,
  skip_next: false,
};

describe('Native alarm recovery', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(AlarmEngine.isAvailable).mockReturnValue(true);
    jest.mocked(listAlarms).mockResolvedValue([alarm]);
    jest.mocked(saveAlarm).mockResolvedValue(undefined);
  });

  it('updates recovered future trigger', async () => {
    const next = Date.now() + 3600000;

    jest.mocked(AlarmEngine.getRecoveryState).mockReturnValue({
      nextTriggerAt: next,
      missedAt: null,
    });

    await reconcileNativeAlarms();

    expect(saveAlarm).toHaveBeenCalledWith({
      ...alarm,
      next_trigger_at: new Date(next).toISOString(),
    });
  });

  it('does not modify disabled alarms', async () => {
    jest.mocked(listAlarms).mockResolvedValue([
      { ...alarm, enabled: false },
    ]);

    await reconcileNativeAlarms();

    expect(saveAlarm).not.toHaveBeenCalled();
  });

  it('handles unavailable native module', async () => {
    jest.mocked(AlarmEngine.isAvailable).mockReturnValue(false);

    await reconcileNativeAlarms();

    expect(listAlarms).not.toHaveBeenCalled();
  });
    it('disables a missed one-time alarm', async () => {
    const missed = Date.now() - 60000;

    const oneTimeAlarm = {
      ...alarm,
      repeat_days: [],
      next_trigger_at: new Date(missed).toISOString(),
    };

    jest.mocked(listAlarms).mockResolvedValue([oneTimeAlarm]);

    jest.mocked(AlarmEngine.getRecoveryState).mockReturnValue({
      nextTriggerAt: null,
      missedAt: missed,
    });

    await reconcileNativeAlarms();

    expect(saveAlarm).toHaveBeenCalledWith({
      ...oneTimeAlarm,
      enabled: false,
      next_trigger_at: null,
    });
  });

  it('ignores an outdated missed alarm record', async () => {
    const next = Date.now() + 3600000;

    jest.mocked(listAlarms).mockResolvedValue([
      {
        ...alarm,
        repeat_days: [],
        next_trigger_at: new Date(next).toISOString(),
      },
    ]);

    jest.mocked(AlarmEngine.getRecoveryState).mockReturnValue({
      nextTriggerAt: null,
      missedAt: Date.now() - 60000,
    });

    await reconcileNativeAlarms();

    expect(saveAlarm).not.toHaveBeenCalled();
  });
});