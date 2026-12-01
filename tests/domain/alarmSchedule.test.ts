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
});
