export interface AlarmScheduleInput {
  time: string;
  repeat_days: number[];
}

export function alarmIdToNativeId(id: string): number {
  // Stable FNV-1a 32-bit hash mapped to positive signed 31-bit int.
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const positive = hash >>> 0;
  return (positive % 2147480000) + 1;
}

function parseTime(time: string): { hours: number; minutes: number } | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return null;
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

export function computeNextTriggerAt(
  alarm: AlarmScheduleInput,
  now: Date = new Date(),
): string | null {
  const parts = parseTime(alarm.time);
  if (!parts) return null;

  const base = new Date(now);
  base.setSeconds(0, 0);

  const repeatDays = [...new Set(alarm.repeat_days)].filter(
    (d) => Number.isInteger(d) && d >= 0 && d <= 6,
  );

  if (repeatDays.length === 0) {
    const candidate = new Date(base);
    candidate.setHours(parts.hours, parts.minutes, 0, 0);
    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate.toISOString();
  }

  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(base);
    candidate.setDate(candidate.getDate() + offset);
    candidate.setHours(parts.hours, parts.minutes, 0, 0);
    if (!repeatDays.includes(candidate.getDay())) continue;
    if (candidate.getTime() <= now.getTime()) continue;
    return candidate.toISOString();
  }

  return null;
}
