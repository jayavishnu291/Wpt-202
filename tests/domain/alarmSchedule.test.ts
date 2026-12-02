import { alarmIdToNativeId, computeNextTriggerAt } from '../../src/domain/alarmSchedule';

describe('alarm scheduling domain', () => {
  it('maps alarm ids to stable positive native ids', () => {
    const a = alarmIdToNativeId('alarm-1');
    const b = alarmIdToNativeId('alarm-1');
    const c = alarmIdToNativeId('alarm-2');
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(0);
    expect(c).toBeGreaterThan(0);
    expect(a).not.toBe(c);
  });

  it('computes next trigger for one-time alarm today or tomorrow', () => {
    const now = new Date('2026-05-20T08:00:00.000Z');
    const later = computeNextTriggerAt({ time: '09:30', repeat_days: [] }, new Date(now));
    expect(later).not.toBeNull();
    const earlier = computeNextTriggerAt({ time: '07:30', repeat_days: [] }, new Date(now));
    expect(earlier).not.toBeNull();
    expect(new Date(earlier as string).getTime()).toBeGreaterThan(now.getTime());
  });

  it('computes next trigger for repeating alarm', () => {
    const now = new Date('2026-05-20T08:00:00.000Z'); // Wed
    const next = computeNextTriggerAt({ time: '08:30', repeat_days: [3, 5] }, now);
    expect(next).not.toBeNull();
  });

  it('returns null for invalid alarm times instead of scheduling a bad alarm', () => {
    expect(computeNextTriggerAt({ time: '25:00', repeat_days: [] })).toBeNull();
    expect(computeNextTriggerAt({ time: '07:60', repeat_days: [] })).toBeNull();
    expect(computeNextTriggerAt({ time: '', repeat_days: [] })).toBeNull();
  });

  it('always returns a future trigger for expired one-time and repeating alarms', () => {
    const now = new Date('2026-05-20T12:00:00.000Z');

    const oneTime = computeNextTriggerAt({ time: '07:00', repeat_days: [] }, now);
    expect(oneTime).not.toBeNull();
    expect(Date.parse(oneTime as string)).toBeGreaterThan(now.getTime());

    const repeating = computeNextTriggerAt({
      time: '07:00',
      repeat_days: [3, 3, 5, 9, -1],
    }, now);
    expect(repeating).not.toBeNull();
    expect(Date.parse(repeating as string)).toBeGreaterThan(now.getTime());
  });
});
