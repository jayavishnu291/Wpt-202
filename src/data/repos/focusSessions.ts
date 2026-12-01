import { getDatabase } from '../db';
import type { DatabaseAdapter } from '../db/adapter';

export type FocusSessionResult = 'bloom' | 'bud';

export interface ActiveFocusSession {
  id: string;
  startAt: string;
  plannedMinutes: number;
  flowerSeed: string;
}

interface ActiveFocusRow {
  id: string;
  start_at: string;
  planned_min: number;
  flower_seed: string | null;
}

function createFocusSessionId(): string {
  return `focus-${Date.now().toString(36)}-${Math.floor(Math.random() * 1_000_000).toString(36)}`;
}

/**
 * Returns the newest unfinished focus session, if one exists.
 * An active session has no `end_at` and no `result`.
 */
export async function getActiveFocusSession(
  database?: DatabaseAdapter,
): Promise<ActiveFocusSession | null> {
  const db = database ?? await getDatabase();
  const rows = await db.all<ActiveFocusRow>(
    `SELECT id, start_at, planned_min, flower_seed
     FROM focus_sessions
     WHERE end_at IS NULL AND result IS NULL
     ORDER BY start_at DESC
     LIMIT 1`,
  );

  const row = rows[0];
  return row
    ? {
        id: row.id,
        startAt: row.start_at,
        plannedMinutes: row.planned_min,
        flowerSeed: row.flower_seed ?? '42',
      }
    : null;
}

/**
 * Starts a session, reusing an existing unfinished session when present so a
 * second Start action cannot create two concurrent active sessions.
 */
export async function startFocusSession(
  input: { startAt: string; plannedMinutes: number; flowerSeed: string },
  database?: DatabaseAdapter,
): Promise<ActiveFocusSession> {
  const db = database ?? await getDatabase();
  const active = await getActiveFocusSession(db);
  if (active) {
    return active;
  }

  const session: ActiveFocusSession = {
    id: createFocusSessionId(),
    startAt: input.startAt,
    plannedMinutes: input.plannedMinutes,
    flowerSeed: input.flowerSeed,
  };

  await db.run(
    `INSERT INTO focus_sessions (id, start_at, planned_min, flower_seed)
     VALUES (?, ?, ?, ?)`,
    [session.id, session.startAt, session.plannedMinutes, session.flowerSeed],
  );

  return session;
}

/** Marks an unfinished session complete or ended early. */
export async function finishFocusSession(
  input: {
    id: string;
    endAt: string;
    result: FocusSessionResult;
    passUsed?: boolean;
  },
  database?: DatabaseAdapter,
): Promise<void> {
  const db = database ?? await getDatabase();

  await db.run(
    `UPDATE focus_sessions
     SET end_at = ?, result = ?, pass_used = ?
     WHERE id = ? AND end_at IS NULL`,
    [
      input.endAt,
      input.result,
      input.passUsed ? 1 : 0,
      input.id,
    ],
  );
}
