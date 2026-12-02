
import { requireOptionalNativeModule } from 'expo-modules-core';

export type AlarmEngineTexts = {
    title: string;
    body: string;
    stop: string;
    channelName: string;
};

export type AlarmEngineStatus = {
    androidVersion: string;
    sdk: number;
    brand: string;
    model: string;
    exactAlarmsAllowed: boolean;
    notificationsAllowed: boolean;
    fullScreenAllowed: boolean;
    ringingId?: number;
    ringingSince?: number;
    scheduled: {
        id: number;
        at: number;
        repeatDays: number[];
        consumed: boolean;
        scheduleFailed?: boolean;
    }[];
};

export type AlarmLogEntry = {
    at: number;
    type: string;
    detail: string;
};

type AlarmEngineNative = {
    configure: (
        texts: AlarmEngineTexts,
        rampStartPercent: number,
        rampEndPercent: number,
        rampSeconds: number,
    ) => boolean;

    canScheduleExactAlarms: () => boolean;
    getStatus: () => AlarmEngineStatus;
    openExactAlarmSettings: () => boolean;
    openFullScreenSettings: () => boolean;

    scheduleTestAlarm: (
        timeMs: number
    ) => Promise<'exact' | 'inexact'>;
    scheduleAlarm: (
        id: number,
        timeMs: number,
        repeatDays: number[],
        config: {
            label: string;
            sound: string | null;
            vibration: boolean;
            snoozeOn: boolean;
            snoozeDurationMinutes: number;
            snoozeCount: number;
            snoozesUsed: number;
            missionType?: string | null;
            missionLevel?: number | null;
            missionCount?: number | null;
            missionText?: string | null;
        },
    ) => Promise<'exact' | 'inexact'>;
    snoozeAlarm: (id: number) => Promise<boolean>;
    dismissAlarm: (id: number) => Promise<boolean>;
    getStoredAlarm: (id: number) => {
        id: number; at: number; repeatDays: number[]; snoozesUsed: number; originalAt?: number | null; consumed: boolean; snoozeOn: boolean;
    } | null;
    cancelAlarm: (id: number) => Promise<boolean>;

    cancelTestAlarm: () => Promise<boolean>;
    readLog: () => string;
    clearLog: () => boolean;
    readEvents: () => string;
    clearEvents: () => boolean;
    readSchedules?: () => string;
};

const AlarmEngine =
    requireOptionalNativeModule<AlarmEngineNative>('AlarmEngine');

function native(): AlarmEngineNative {
    if (!AlarmEngine) {
        throw new Error(
            'Android native AlarmEngine module unavailable.'
        );
    }

    return AlarmEngine;
}

export function isAvailable(): boolean {
    return AlarmEngine !== null;
}

export function configure(
    texts: AlarmEngineTexts,
    ramp: {
        startPercent: number;
        endPercent: number;
        seconds: number;
    },
): void {
    native().configure(
        texts,
        ramp.startPercent,
        ramp.endPercent,
        ramp.seconds,
    );
}

export function canScheduleExactAlarms(): boolean {
    return AlarmEngine?.canScheduleExactAlarms() ?? false;
}

export function getStatus(): AlarmEngineStatus {
    return native().getStatus();
}

export function openExactAlarmSettings(): void {
    native().openExactAlarmSettings();
}

export function openFullScreenSettings(): void {
    native().openFullScreenSettings();
}

export function scheduleTestAlarm(
    timeMs: number
): Promise<'exact' | 'inexact'> {
    return native().scheduleTestAlarm(timeMs);
}

export type AlarmScheduleConfig = {
    label: string;
    sound: string | null;
    vibration: boolean;
    snoozeOn: boolean;
    snoozeDurationMinutes: number;
    snoozeCount: number;
    snoozesUsed: number;
    missionType?: string | null;
    missionLevel?: number | null;
    missionCount?: number | null;
    missionText?: string | null;
};

export function scheduleAlarm(
    id: number,
    timeMs: number,
    repeatDays: number[] = [],
    config: AlarmScheduleConfig,
): Promise<'exact' | 'inexact'> {
    return native().scheduleAlarm(id, timeMs, repeatDays, config);
}

export function snoozeAlarm(id: number): Promise<boolean> {
    const mod = AlarmEngine;
    if (!mod) return Promise.resolve(false);
    return mod.snoozeAlarm(id);
}

export function dismissAlarm(id: number): Promise<boolean> {
    const mod = AlarmEngine;
    if (!mod) return Promise.resolve(false);
    return mod.dismissAlarm(id);
}

export function cancelAlarm(id: number): Promise<boolean> {
    return native().cancelAlarm(id);
}

export function cancelTestAlarm(): Promise<boolean> {
    return native().cancelTestAlarm();
}

export type AlarmEngineEvent = {
    at: number;
    type: 'snoozed' | 'dismissed' | string;
    alarmId: number;
    payload?: Record<string, unknown>;
};

export function readLog(): AlarmLogEntry[] {
    return JSON.parse(native().readLog()) as AlarmLogEntry[];
}

export function clearLog(): void {
    native().clearLog();
}

export function readEvents(): AlarmEngineEvent[] {
    const mod = AlarmEngine;
    if (!mod || typeof mod.readEvents !== 'function') return [];
    try {
        return JSON.parse(mod.readEvents()) as AlarmEngineEvent[];
    } catch {
        return [];
    }
}

export function clearEvents(): void {
    const mod = AlarmEngine;
    if (!mod || typeof mod.clearEvents !== 'function') return;
    mod.clearEvents();
}

export type StoredAlarm = {
    id: number;
    at: number;
    repeatDays: number[];
    label?: string;
    sound?: string | null;
    vibration?: boolean;
    snoozeOn?: boolean;
    snoozeDurationMinutes?: number;
    snoozeCount?: number;
    snoozesUsed?: number;
    originalAt?: number | null;
    consumed?: boolean;
    scheduleFailed?: boolean;
    missionType?: string | null;
    missionLevel?: number | null;
    missionCount?: number | null;
    missionText?: string | null;
};

export function readSchedules(): StoredAlarm[] {
    const mod = AlarmEngine;
    if (!mod || typeof mod.readSchedules !== 'function') return [];

    try {
        const parsed: unknown = JSON.parse(mod.readSchedules());
        return Array.isArray(parsed) ? parsed as StoredAlarm[] : [];
    } catch {
        return [];
    }
}
