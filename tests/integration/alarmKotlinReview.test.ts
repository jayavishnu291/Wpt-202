import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');

function read(relativePath: string): string {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function block(source: string, startToken: string, endToken: string): string {
  const start = source.indexOf(startToken);
  const end = source.indexOf(endToken, start);
  if (start < 0 || end < 0) throw new Error(`Missing block: ${startToken}`);
  return source.slice(start, end);
}

const actions = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmActions.kt',
);
const receiver = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmReceiver.kt',
);
const boot = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/BootReceiver.kt',
);
const store = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmStore.kt',
);
const ringingService = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmRingingService.kt',
);
const ringActivity = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmRingActivity.kt',
);

function occurrenceCount(source: string, token: string): number {
  return source.split(token).length - 1;
}

describe('Kotlin review corrections — snooze failure handling', () => {
  const snooze = block(actions, 'fun snooze(', 'fun dismiss(');

  it('schedules the snooze before stopping the ringing alarm', () => {
    const scheduleAt = snooze.indexOf('AlarmScheduler.schedule(context, id, nextAt)');
    const stopAt = snooze.indexOf('stopRinging(context)');

    expect(scheduleAt).toBeGreaterThan(-1);
    expect(stopAt).toBeGreaterThan(scheduleAt);
    expect(occurrenceCount(snooze, 'stopRinging(context)')).toBe(1);
  });

  it('keeps ringing and reports failure when native scheduling throws', () => {
    const catchBlock = block(snooze, '} catch (e: Exception) {', '// Only stop');

    expect(catchBlock).toContain('return false');
    expect(catchBlock).not.toContain('stopRinging');
    expect(catchBlock).not.toContain('AlarmStore.remove');
  });

  it('does not falsely report success when the snooze limit is reached', () => {
    const limitBlock = block(snooze, 'if (stored.snoozesUsed >= stored.snoozeCount)', 'val now');

    expect(limitBlock).toContain('snooze_limit');
    expect(limitBlock).toContain('return false');
    expect(limitBlock).not.toContain('stopRinging');
    expect(limitBlock).not.toContain('appendEvent');
  });

  it('preserves ringing in the service and activity after a failed snooze', () => {
    const serviceSnooze = block(ringingService, 'if (intent?.action == "SNOOZE")', 'val ringIntent');

    expect(serviceSnooze).toContain('val ok = AlarmActions.snooze(this, alarmId)');
    expect(serviceSnooze).toContain('if (!ok)');
    expect(serviceSnooze).toContain('return START_NOT_STICKY');
    expect(serviceSnooze.indexOf('if (!ok)')).toBeLessThan(
      serviceSnooze.indexOf('stopRinging()'),
    );

    expect(ringActivity).toContain(
      'if (AlarmActions.snooze(this@AlarmRingActivity, alarmId)) finish()',
    );
    expect(ringActivity).not.toContain(
      'AlarmActions.snooze(this@AlarmRingActivity, alarmId)\n                    finish()',
    );
  });
});

describe('Kotlin review corrections — repeating alarm recovery', () => {
  const repeatBranch = block(
    receiver,
    'if (repeatDays.isNotEmpty()) {',
    '// One-time or snoozed one-time',
  );
  const dismissalBranch = block(
    actions,
    'if (stored.repeatDays.isNotEmpty()) {',
    'AlarmScheduler.cancel',
  );

  it('never removes a native repeating record when scheduling fails', () => {
    expect(repeatBranch).not.toContain('AlarmStore.remove');
    expect(dismissalBranch).not.toContain('AlarmStore.remove');
    expect(boot).toContain('AlarmActions.markScheduleFailure(context, alarm.id, "boot"');
  });

  it('only persists the next trigger after the native schedule succeeds', () => {
    const scheduleAt = repeatBranch.indexOf(
      'val result = AlarmScheduler.schedule(context, id, nextAt)',
    );
    const successAt = repeatBranch.indexOf('scheduled = true');
    const saveAt = repeatBranch.indexOf('AlarmStore.save(');
    const guardAt = repeatBranch.indexOf('if (scheduled) {');

    expect(scheduleAt).toBeGreaterThan(-1);
    expect(successAt).toBeGreaterThan(scheduleAt);
    expect(guardAt).toBeGreaterThan(successAt);
    expect(saveAt).toBeGreaterThan(guardAt);
  });

  it('returns an accurate failure result from dismiss', () => {
    const catchBlock = block(
      dismissalBranch,
      '} catch (e: Exception) {',
      '} else {',
    );

    expect(catchBlock).toContain('markScheduleFailure(context, id, "dismiss", e)');
    expect(catchBlock).toContain('return false');
  });

  it('persists a recoverable failure state with the full configuration', () => {
    const failure = block(actions, 'fun markScheduleFailure(', 'fun stopRinging(');

    expect(failure).toContain('scheduleFailed = true');
    for (const key of [
      'repeatDays = stored.repeatDays',
      'sound = stored.sound',
      'vibration = stored.vibration',
      'snoozeOn = stored.snoozeOn',
      'snoozeDurationMinutes = stored.snoozeDurationMinutes',
      'snoozeCount = stored.snoozeCount',
      'snoozesUsed = stored.snoozesUsed',
      'originalAt = stored.originalAt',
    ]) {
      expect(failure).toContain(key);
    }
    expect(failure).toContain('appendEvent(context, "schedule_failed"');
  });

  it('recovers after restart and reboot without duplicating the alarm id', () => {
    expect(store).toContain('val scheduleFailed: Boolean = false');
    expect(boot).toContain('catch (e: Exception) {');
    expect(boot).toContain('continue');
    expect(read('src/services/alarmScheduling.ts')).toContain(
      "if (native && native.scheduleFailed !== true) continue;",
    );
    expect(repeatBranch).toContain('AlarmScheduler.schedule(context, id, nextAt)');
    expect(occurrenceCount(repeatBranch, 'AlarmScheduler.schedule(context, id,')).toBe(1);
  });
});

describe('Kotlin review corrections — storage migration', () => {
  it('merges legacy records instead of skipping when destination is non-empty', () => {
    expect(store).toContain('for (id in legacy.keys())');
    expect(store).toContain('if (!merged.has(id))');
    expect(store).toContain('merged.put(id, legacy.opt(id))');
  });

  it('verifies the destination write before removing legacy data', () => {
    const commitAt = store.indexOf(
      'if (!devicePrefs.edit().putString(KEY, merged.toString()).commit()) return',
    );
    const removeAt = store.indexOf('legacyPrefs.edit().remove(KEY).commit()', commitAt);

    expect(commitAt).toBeGreaterThan(-1);
    expect(removeAt).toBeGreaterThan(commitAt);
  });
});

/**
 * Behavioral model of `AlarmStore.migrateLegacy`. Kotlin cannot be executed in
 * this environment, so these SM-01..SM-09 cases exercise the same merge rules
 * the native code implements, while the static assertions above keep the model
 * honest.
 */
type AlarmEntry = Record<string, unknown> | number;
type Prefs = Record<string, string>;

type FakeStorage = {
  legacy: Prefs;
  device: Prefs;
  deviceWritable: boolean;
  legacyVisible: boolean;
};

const PREF_KEY = 'alarms';

function migrate(storage: FakeStorage): void {
  if (!storage.legacyVisible) return;
  const raw = storage.legacy[PREF_KEY];
  if (!raw) return;

  const legacy = JSON.parse(raw) as Record<string, AlarmEntry>;
  const current = storage.device[PREF_KEY];
  const merged = current ? JSON.parse(current) as Record<string, AlarmEntry> : {};

  let added = 0;
  for (const id of Object.keys(legacy)) {
    if (!(id in merged)) {
      merged[id] = legacy[id];
      added += 1;
    }
  }

  if (added === 0) {
    delete storage.legacy[PREF_KEY];
    return;
  }

  if (!storage.deviceWritable) return;

  storage.device[PREF_KEY] = JSON.stringify(merged);
  delete storage.legacy[PREF_KEY];
}

function deviceEntries(storage: FakeStorage): Record<string, AlarmEntry> {
  const raw = storage.device[PREF_KEY];
  return raw ? JSON.parse(raw) as Record<string, AlarmEntry> : {};
}

function makeStorage(
  legacy: Record<string, AlarmEntry>,
  device: Record<string, AlarmEntry> = {},
): FakeStorage {
  return {
    legacy: { [PREF_KEY]: JSON.stringify(legacy) },
    device: Object.keys(device).length > 0
      ? { [PREF_KEY]: JSON.stringify(device) }
      : {},
    deviceWritable: true,
    legacyVisible: true,
  };
}

function fullAlarm(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    at: 1_800_000_000_000,
    days: [1, 4],
    label: 'Wake up',
    sound: 'morning-bell',
    vibration: true,
    snoozeOn: true,
    snoozeDurationMinutes: 5,
    snoozeCount: 2,
    snoozesUsed: 1,
    originalAt: 1_799_999_700_000,
    consumed: false,
    scheduleFailed: false,
    missionType: 'math',
    missionLevel: 2,
    missionCount: 2,
    missionText: 'Solve 2 sums',
    ...overrides,
  };
}

describe('storage migration (SM-01..SM-09)', () => {
  it('SM-01 migration with empty destination storage', () => {
    const storage = makeStorage({ '101': fullAlarm(), '102': fullAlarm() });

    migrate(storage);

    expect(Object.keys(deviceEntries(storage)).sort()).toEqual(['101', '102']);
    expect(storage.legacy[PREF_KEY]).toBeUndefined();
  });

  it('SM-02 migration with existing destination records', () => {
    const storage = makeStorage(
      { '101': fullAlarm({ label: 'Legacy' }), '102': fullAlarm() },
      { '101': fullAlarm({ label: 'Device' }) },
    );

    migrate(storage);

    const entries = deviceEntries(storage);
    expect(Object.keys(entries).sort()).toEqual(['101', '102']);
    expect(entries['101']).toMatchObject({ label: 'Device' });
    expect(entries['102']).toMatchObject({ label: 'Wake up' });
  });

  it('SM-03 duplicate alarm ID handling preserves the destination record', () => {
    const storage = makeStorage(
      { '101': fullAlarm({ at: 1, label: 'Legacy' }) },
      { '101': fullAlarm({ at: 2, label: 'Device' }) },
    );

    migrate(storage);

    expect(deviceEntries(storage)['101']).toMatchObject({ at: 2, label: 'Device' });
    expect(storage.legacy[PREF_KEY]).toBeUndefined();
  });

  it('SM-04 failed destination storage write retains legacy records', () => {
    const storage = makeStorage({ '101': fullAlarm() });
    storage.deviceWritable = false;

    migrate(storage);

    expect(storage.device[PREF_KEY]).toBeUndefined();
    expect(storage.legacy[PREF_KEY]).toBeDefined();
  });

  it('SM-05 legacy timestamp-only record compatibility', () => {
    const storage = makeStorage({ '101': 1_800_000_000_000 });

    migrate(storage);

    const entry = deviceEntries(storage)['101'];
    expect(typeof entry).toBe('number');
    expect(entry).toBe(1_800_000_000_000);
  });

  it('SM-06 application upgrade without alarm data loss', () => {
    const storage = makeStorage({ '101': fullAlarm() });

    migrate(storage);
    migrate(storage);

    expect(deviceEntries(storage)['101']).toEqual(fullAlarm());
  });

  it('SM-07 device reboot and unlock behavior', () => {
    const storage = makeStorage(
      { '101': fullAlarm({ label: 'Legacy' }) },
      { '202': fullAlarm({ label: 'Device only' }) },
    );

    // Before unlock, credential-protected records are not visible.
    storage.legacyVisible = false;
    migrate(storage);
    expect(deviceEntries(storage)['202']).toMatchObject({ label: 'Device only' });
    expect(deviceEntries(storage)['101']).toBeUndefined();

    // After unlock, the missing legacy record is merged in.
    storage.legacyVisible = true;
    migrate(storage);
    expect(Object.keys(deviceEntries(storage)).sort()).toEqual(['101', '202']);
  });

  it('SM-08 repeated migration without duplicate records or data loss', () => {
    const storage = makeStorage({ '101': fullAlarm(), '102': fullAlarm() });

    migrate(storage);
    migrate(storage);
    migrate(storage);

    expect(Object.keys(deviceEntries(storage)).sort()).toEqual(['101', '102']);
    expect(storage.legacy[PREF_KEY]).toBeUndefined();
  });

  it('SM-09 alarm configuration preservation', () => {
    const storage = makeStorage({
      '101': fullAlarm(),
      '102': fullAlarm({
        days: [],
        sound: null,
        vibration: false,
        snoozeOn: false,
        snoozesUsed: 0,
        consumed: true,
        scheduleFailed: true,
      }),
    });

    migrate(storage);

    const entries = deviceEntries(storage);
    expect(entries['101']).toEqual(fullAlarm());
    expect(entries['102']).toEqual(fullAlarm({
      days: [],
      sound: null,
      vibration: false,
      snoozeOn: false,
      snoozesUsed: 0,
      consumed: true,
      scheduleFailed: true,
    }));
  });
});
