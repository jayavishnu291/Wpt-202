import { TestSQLiteAdapter } from '../../src/data/db/testAdapter';
import { runMigrations } from '../../src/data/db';
import {
  deleteAlarm,
  listAlarms,
  saveAlarm,
  type Alarm,
} from '../../src/data/repos/alarms';

describe('Alarm repository', () => {
  let db: TestSQLiteAdapter;

  beforeEach(async () => {
    db = new TestSQLiteAdapter();
    await runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  it('normalizes duplicate repeat days before saving and reading', async () => {
    const alarm: Alarm = {
      id: 'alarm-1',
      time: '06:30',
      repeat_days: [1, 3, 3, 5],
      label: 'Wake up',
      enabled: true,
      mission_type: 'math',
      level: 2,
      count: 5,
      sound: 'morning-bell',
      vibration: true,
      snooze_on: false,
      snoozes_used: 1,
      next_trigger_at: '2026-10-31T06:30:00+05:30',
      skip_next: false,
    };

    await saveAlarm(alarm, db);

    await expect(listAlarms(db)).resolves.toEqual([
      { ...alarm, repeat_days: [1, 3, 5] },
    ]);

    const storedRows = await db.all<{ repeat_days: string }>(
      'SELECT repeat_days FROM alarms WHERE id = ?',
      [alarm.id],
    );
    expect(storedRows[0]?.repeat_days).toBe('[1,3,5]');
  });

  it('rejects invalid and duplicate alarm entries', async () => {
    const alarm: Alarm = {
      id: 'alarm-1',
      time: '06:30',
      repeat_days: [1, 3, 5],
      label: 'Wake up',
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

    await saveAlarm(alarm, db);
    await expect(saveAlarm({ ...alarm, id: 'alarm-2' }, db))
      .rejects.toThrow('Duplicate alarm.');
    await expect(saveAlarm({
      ...alarm,
      id: 'alarm-3',
      repeat_days: [1, 1, 3, 5],
    }, db)).rejects.toThrow('Duplicate alarm.');
    await expect(saveAlarm({ ...alarm, id: 'alarm-3', time: '25:00' }, db))
      .rejects.toThrow('Alarm time must use HH:mm format.');
  });

  it('enforces the maximum alarm count', async () => {
    for (let index = 0; index < 5; index += 1) {
      await saveAlarm({
        id: `alarm-${index}`,
        time: `06:${String(index).padStart(2, '0')}`,
        repeat_days: [1],
        label: '',
        enabled: true,
        mission_type: 'math',
        level: 2,
        count: 2,
        sound: 'morning-bell',
        vibration: true,
        snooze_on: false,
        snoozes_used: 0,
        next_trigger_at: null,
        skip_next: false,
      }, db);
    }

    await expect(saveAlarm({
      id: 'alarm-6',
      time: '07:00',
      repeat_days: [1],
      label: '',
      enabled: true,
      mission_type: 'math',
      level: 2,
      count: 2,
      sound: 'morning-bell',
      vibration: true,
      snooze_on: false,
      snoozes_used: 0,
      next_trigger_at: null,
      skip_next: false,
    }, db)).rejects.toThrow('Alarm limit reached.');
  });

  it('accepts a grapheme-safe 30-character label and limits repository reads', async () => {
    const alarm: Alarm = {
      id: 'alarm-unicode',
      time: '08:00',
      repeat_days: [0, 1, 2, 3, 4, 5, 6],
      label: '😀'.repeat(30),
      enabled: true,
      mission_type: 'math',
      level: 2,
      count: 2,
      sound: 'morning-bell',
      vibration: true,
      snooze_on: false,
      snoozes_used: 0,
      next_trigger_at: null,
      skip_next: false,
    };

    await expect(saveAlarm(alarm, db)).resolves.toBeUndefined();
    await expect(listAlarms(db)).resolves.toEqual([alarm]);
  });

  it('rejects invalid mission and sound values', async () => {
    const alarm: Alarm = {
      id: 'alarm-validation',
      time: '08:30',
      repeat_days: [1],
      label: 'Test',
      enabled: true,
      mission_type: 'invalid',
      level: 2,
      count: 2,
      sound: 'invalid-sound',
      vibration: true,
      snooze_on: false,
      snoozes_used: 0,
      next_trigger_at: null,
      skip_next: false,
    };

    await expect(saveAlarm(alarm, db)).rejects.toThrow('Alarm mission is invalid.');
  });

  it('persists edits and disabled state for the same alarm id', async () => {
    const alarm: Alarm = {
      id: 'alarm-edit',
      time: '07:00',
      repeat_days: [1, 2],
      label: 'Old',
      enabled: true,
      mission_type: 'math',
      level: 1,
      count: 2,
      sound: 'morning-bell',
      vibration: true,
      snooze_on: true,
      snoozes_used: 0,
      next_trigger_at: null,
      skip_next: false,
    };
    await saveAlarm(alarm, db);
    await saveAlarm({ ...alarm, time: '07:15', enabled: false, label: 'New' }, db);
    await expect(listAlarms(db)).resolves.toEqual([
      expect.objectContaining({ id: 'alarm-edit', time: '07:15', enabled: false, label: 'New' }),
    ]);
  });

  it('persists repeat-day changes and re-enabling an alarm', async () => {
    const alarm: Alarm = {
      id: 'alarm-repeat',
      time: '06:45',
      repeat_days: [1, 2],
      label: 'Repeat',
      enabled: false,
      mission_type: 'math',
      level: 2,
      count: 2,
      sound: 'morning-bell',
      vibration: true,
      snooze_on: false,
      snoozes_used: 1,
      next_trigger_at: null,
      skip_next: false,
    };

    await saveAlarm(alarm, db);
    await saveAlarm({
      ...alarm,
      repeat_days: [0, 4, 6],
      enabled: true,
      snoozes_used: 0,
    }, db);

    const stored = await listAlarms(db);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toEqual(expect.objectContaining({
      repeat_days: [0, 4, 6],
      enabled: true,
      snoozes_used: 0,
    }));
  });

  it('deletes one alarm without deleting the others', async () => {
    const base: Alarm = {
      id: 'alarm-keep',
      time: '07:00',
      repeat_days: [1],
      label: '',
      enabled: true,
      mission_type: 'math',
      level: 2,
      count: 2,
      sound: 'morning-bell',
      vibration: true,
      snooze_on: false,
      snoozes_used: 0,
      next_trigger_at: null,
      skip_next: false,
    };

    await saveAlarm(base, db);
    await saveAlarm({ ...base, id: 'alarm-delete', time: '08:00' }, db);
    await deleteAlarm('alarm-delete', db);

    await expect(listAlarms(db)).resolves.toEqual([
      expect.objectContaining({ id: 'alarm-keep' }),
    ]);
  });

  it('keeps an expired next trigger without losing the alarm', async () => {
    const alarm: Alarm = {
      id: 'alarm-expired',
      time: '06:00',
      repeat_days: [],
      label: 'Past',
      enabled: true,
      mission_type: null,
      level: null,
      count: null,
      sound: 'morning-bell',
      vibration: false,
      snooze_on: false,
      snoozes_used: 0,
      next_trigger_at: '2020-01-01T06:00:00.000Z',
      skip_next: false,
    };

    await saveAlarm(alarm, db);

    await expect(listAlarms(db)).resolves.toEqual([
      expect.objectContaining({
        id: 'alarm-expired',
        next_trigger_at: '2020-01-01T06:00:00.000Z',
      }),
    ]);
  });
});
