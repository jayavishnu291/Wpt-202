import fs from 'node:fs';
import path from 'node:path';

import { rules } from '../../config/rules';

const root = path.resolve(__dirname, '../..');

function read(relativePath: string): string {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

const kotlinModule = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmEngineModule.kt',
);
const kotlinActions = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmActions.kt',
);
const kotlinStore = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmStore.kt',
);
const kotlinScheduler = read(
  'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmScheduler.kt',
);
const bridge = read('modules/alarm-engine/src/index.ts');
const service = read('src/services/alarmScheduling.ts');

function kotlinFunctions(): string[] {
  return [...kotlinModule.matchAll(/(?:Async)?Function\("([A-Za-z0-9_]+)"\)/g)]
    .map((match) => match[1]);
}

function bridgeMethods(): string[] {
  const start = bridge.indexOf('type AlarmEngineNative = {');
  const end = bridge.indexOf('};', start);
  if (start < 0 || end < 0) throw new Error('AlarmEngineNative type not found');

  const typeBlock = bridge.slice(start, end);
  return [...typeBlock.matchAll(/^ {4}([A-Za-z0-9_]+)\??:/gm)]
    .map((match) => match[1]);
}

function scriptBlock(source: string, startToken: string, endToken: string): string {
  const start = source.indexOf(startToken);
  const end = source.indexOf(endToken, start);

  if (start < 0 || end < 0) throw new Error(`Missing block: ${startToken}`);
  return source.slice(start, end);
}

describe('AlarmEngine native/TypeScript contract', () => {
  it('exposes the same native methods in Kotlin and the TypeScript bridge', () => {
    const native = kotlinFunctions().sort();
    const bridgeNames = bridgeMethods().sort();

    expect(native).toEqual(bridgeNames);
    expect(native).toEqual(expect.arrayContaining([
      'scheduleAlarm',
      'cancelAlarm',
      'snoozeAlarm',
      'dismissAlarm',
      'readEvents',
      'readSchedules',
    ]));
  });

  it('keeps the scheduleAlarm argument count and config keys aligned', () => {
    expect(kotlinModule).toContain(
      'AsyncFunction("scheduleAlarm") { id: Int, timeMs: Double, repeatDays: List<Int>, config: Map<String, Any?> ->',
    );
    expect(bridge).toContain(
      'native().scheduleAlarm(id, timeMs, repeatDays, config)',
    );

    const kotlinConfigKeys = new Set(
      [...kotlinModule.matchAll(/config\["([A-Za-z0-9_]+)"\]/g)]
        .map((match) => match[1]),
    );

    expect([...kotlinConfigKeys].sort()).toEqual([
      'label',
      'missionCount',
      'missionLevel',
      'missionText',
      'missionType',
      'snoozeCount',
      'snoozeDurationMinutes',
      'snoozeOn',
      'snoozesUsed',
      'sound',
      'vibration',
    ]);

    const scheduleCall = scriptBlock(
      service,
      'AlarmEngine.scheduleAlarm(',
      ');',
    );

    for (const key of kotlinConfigKeys) {
      expect(scheduleCall).toContain(`${key}:`);
    }
  });

  it('persists every alarm setting in the native store', () => {
    const storeKeys = [
      'sound',
      'vibration',
      'snoozeOn',
      'snoozeDurationMinutes',
      'snoozeCount',
      'snoozesUsed',
      'originalAt',
      'consumed',
      'missionType',
      'missionLevel',
      'missionCount',
      'missionText',
    ];

    for (const key of storeKeys) {
      expect(kotlinStore).toContain(`"${key}"`);
    }

    // Legacy entries that stored only a timestamp must still parse.
    expect(kotlinStore).toContain('is Number ->');
  });

  it('writes snooze and dismiss events that the JS reconciler understands', () => {
    expect(kotlinActions).toContain('appendEvent(context, "snoozed"');
    expect(kotlinActions).toContain('appendEvent(context, "dismissed"');
    expect(kotlinActions).toContain('"nextAt" to nextAt');
    expect(kotlinActions).toContain('"snoozesUsed" to stored.snoozesUsed + 1');
    expect(kotlinActions).toContain('"repeat" to stored.repeatDays.isNotEmpty()');

    const lifecycle = read('src/domain/alarmLifecycle.ts');
    expect(lifecycle).toContain("payloadNumber(event.payload, 'nextAt')");
    expect(lifecycle).toContain("payloadNumber(event.payload, 'snoozesUsed')");
    expect(lifecycle).toContain('event.payload?.repeat');
  });

  it('uses the same weekday convention on both sides (0 = Sunday)', () => {
    expect(kotlinActions).toContain('java.util.Calendar.DAY_OF_WEEK) - 1');
    expect(read('src/domain/alarmSchedule.ts')).toContain('getDay()');
  });

  it('bundles a native sound resource for every selectable sound id', () => {
    const soundIds = [
      'morning-bell',
      'soft-chimes',
      'birdsong',
      'rising-tone',
      'classic-beep',
      'strong-bell',
    ];

    expect(rules.alarms.defaultSound).toBe('morning-bell');

    for (const soundId of soundIds) {
      const resourceName = soundId.replace(/-/g, '_');
      const resource = path.join(
        root,
        'modules/alarm-engine/android/src/main/res/raw',
        `${resourceName}.wav`,
      );

      expect(fs.existsSync(resource)).toBe(true);
      expect(read('src/data/repos/alarms.ts')).toContain(`'${soundId}'`);
      expect(read('src/ui/alarms/AlarmEditScreen.tsx')).toContain(`id: '${soundId}'`);
    }
  });

  it('does not reschedule native alarms from a past timestamp', () => {
    expect(kotlinScheduler).toContain('require(whenMs > System.currentTimeMillis())');
    expect(service).toContain('whenMs <= Date.now()');
  });

  it('passes snooze and mission settings into the ringing configuration', () => {
    const scheduleCall = scriptBlock(service, 'AlarmEngine.scheduleAlarm(', ');');

    expect(scheduleCall).toContain('snoozeDurationMinutes: rules.alarms.snoozeDurationMinutes');
    expect(scheduleCall).toContain('snoozeCount: rules.alarms.snoozeCount');
    expect(scheduleCall).toContain('missionText: missionTextFor(alarm)');
    expect(read('src/services/alarmScheduling.ts')).toContain('missionType: alarm.mission_type');
  });

  it('exposes repeat days and consumed status in the native status contract', () => {
    expect(kotlinModule).toContain('"repeatDays" to alarm.repeatDays');
    expect(kotlinModule).toContain('"consumed" to alarm.consumed');
    expect(bridge).toContain(
      'scheduled: { id: number; at: number; repeatDays: number[]; consumed: boolean }[];',
    );
    expect(bridge).toContain('consumed: boolean;');
  });

  it('records consumed one-time alarms without deleting the database row', () => {
    const receiver = read(
      'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmReceiver.kt',
    );

    // A fired one-time alarm is marked in the native store.
    expect(receiver).toContain('consumed = true,');
    // Snoozing starts a new live occurrence.
    expect(kotlinActions).toContain('consumed = false,');
    // Dismissing clears the consumed flag.
    expect(kotlinActions).toContain('consumed = false,');
    // JavaScript disables instead of deleting the SQLite record.
    expect(service).toContain('applyConsumedStatus(alarms, schedules, ringingNativeId)');
    expect(read('src/domain/alarmLifecycle.ts')).toContain('enabled: false,');
    // The currently ringing alarm is protected so snooze/dismiss still work.
    expect(kotlinModule).toContain('"ringingId" to');
    expect(bridge).toContain('ringingId?: number;');
    expect(read('src/domain/alarmLifecycle.ts')).toContain(
      'ringingNativeId !== null && schedule.id === ringingNativeId',
    );
    expect(receiver).toContain('AlarmEngineConfig.setRinging(context, id)');
  });

  it('restores a pending snooze after reboot instead of skipping it', () => {
    const bootReceiver = read(
      'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/BootReceiver.kt',
    );

    expect(bootReceiver).toContain(
      'val pendingSnooze = alarm.originalAt != null && alarm.at > now',
    );
    expect(bootReceiver).toContain('val nextAt = when {');
    expect(bootReceiver).toContain('val keepSnoozeCycle = pendingSnooze');
    // Future one-time alarms keep their exact instant.
    expect(bootReceiver).toContain('isOneTime -> alarm.at');
    // Repeating alarms are recomputed from their repeat days.
    expect(bootReceiver).toContain('else -> AlarmActions.nextTriggerMillis(');
    // Missed one-time alarms are consumed, not rolled to the next day.
    expect(bootReceiver).toContain('if (isOneTime && alarm.at <= now)');
    expect(bootReceiver).toContain('AlarmStore.setConsumed(context, alarm.id, true)');
  });

  it('guards vibration waveforms below API 26', () => {
    const ringingService = read(
      'modules/alarm-engine/android/src/main/java/expo/modules/alarmengine/AlarmRingingService.kt',
    );
    const vibration = scriptBlock(
      ringingService,
      'val pattern = longArrayOf(',
      'vibrator = null',
    );

    expect(vibration).toContain('if (Build.VERSION.SDK_INT >= 26)');
    expect(vibration).toContain('VibrationEffect.createWaveform(');
    expect(vibration).toContain('vibrate(pattern, 0)');
  });
});
