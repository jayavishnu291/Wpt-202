import { describe, expect, it, jest } from '@jest/globals';

import {
  calculateNextAlarmTime,
} from '../../src/services/alarmSchedule';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

jest.mock('../../modules/alarm-engine/src', () => ({}));

describe('Android alarm scheduling', () => {
  it('schedules a future alarm today', () => {
    const now = new Date(2026, 11, 1, 6, 0);

    expect(calculateNextAlarmTime('07:00', [], now))
      .toBe(new Date(2026, 11, 1, 7, 0).getTime());
  });

  it('schedules tomorrow when the time has passed', () => {
    const now = new Date(2026, 11, 1, 8, 0);

    expect(calculateNextAlarmTime('07:00', [], now))
      .toBe(new Date(2026, 11, 2, 7, 0).getTime());
  });

  it('respects selected repeat days', () => {
    const now = new Date(2026, 11, 1, 8, 0);

    expect(calculateNextAlarmTime('07:00', [3], now))
      .toBe(new Date(2026, 11, 2, 7, 0).getTime());
  });

  it('supports Sunday repeat alarms', () => {
    const now = new Date(2026, 11, 1, 8, 0);

    expect(calculateNextAlarmTime('07:00', [0], now))
      .toBe(new Date(2026, 11, 6, 7, 0).getTime());
  });

  it('rejects invalid alarm times', () => {
    expect(() => calculateNextAlarmTime('25:00', []))
      .toThrow('Invalid alarm time');
  });

  it('rejects invalid repeat days', () => {
    expect(() => calculateNextAlarmTime('07:00', [8]))
      .toThrow('Invalid repeat day');
  });
});