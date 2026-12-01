import { TestSQLiteAdapter } from '../../src/data/db/testAdapter';
import { runMigrations } from '../../src/data/db';
import {
  finishFocusSession,
  getActiveFocusSession,
  startFocusSession,
} from '../../src/data/repos/focusSessions';

describe('Focus session repository', () => {
  let db: TestSQLiteAdapter;

  beforeEach(async () => {
    db = new TestSQLiteAdapter();
    await runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  it('starts and reads an unfinished session with its flower seed', async () => {
    const session = await startFocusSession(
      {
        startAt: '2026-12-01T09:00:00.000Z',
        plannedMinutes: 25,
        flowerSeed: '1234',
      },
      db,
    );

    expect(session.plannedMinutes).toBe(25);
    expect(session.flowerSeed).toBe('1234');
    expect(session.id).toMatch(/^focus-/);
    expect(await getActiveFocusSession(db)).toEqual(session);
  });

  it('reuses the active session instead of creating a second one', async () => {
    const first = await startFocusSession(
      {
        startAt: '2026-12-01T09:00:00.000Z',
        plannedMinutes: 25,
        flowerSeed: '111',
      },
      db,
    );
    const second = await startFocusSession(
      {
        startAt: '2026-12-01T09:05:00.000Z',
        plannedMinutes: 45,
        flowerSeed: '222',
      },
      db,
    );

    expect(second.id).toBe(first.id);
    expect(second.startAt).toBe(first.startAt);
    expect(second.plannedMinutes).toBe(25);

    const rows = await db.all<{ count: number }>(
      'SELECT COUNT(*) AS count FROM focus_sessions',
    );
    expect(rows[0].count).toBe(1);
  });

  it('finishes a session once and records the outcome and pass usage', async () => {
    const session = await startFocusSession(
      {
        startAt: '2026-12-01T09:00:00.000Z',
        plannedMinutes: 25,
        flowerSeed: '1234',
      },
      db,
    );

    await finishFocusSession(
      {
        id: session.id,
        endAt: '2026-12-01T09:25:00.000Z',
        result: 'bloom',
        passUsed: true,
      },
      db,
    );

    expect(await getActiveFocusSession(db)).toBeNull();

    const rows = await db.all<{
      end_at: string;
      result: string;
      pass_used: number;
    }>(
      'SELECT end_at, result, pass_used FROM focus_sessions WHERE id = ?',
      [session.id],
    );
    expect(rows[0]).toEqual({
      end_at: '2026-12-01T09:25:00.000Z',
      result: 'bloom',
      pass_used: 1,
    });

    // A repeated finish cannot overwrite the first outcome.
    await finishFocusSession(
      {
        id: session.id,
        endAt: '2026-12-01T09:30:00.000Z',
        result: 'bud',
      },
      db,
    );
    const afterRetry = await db.all<{ result: string }>(
      'SELECT result FROM focus_sessions WHERE id = ?',
      [session.id],
    );
    expect(afterRetry[0].result).toBe('bloom');
  });
});
