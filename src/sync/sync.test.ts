import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AuthSession } from '../auth/client.ts';
import { createSyncClient, type RemoteData, type SyncClient } from './client.ts';
import { SYNCED_KEYS, fingerprint, mergeData, serialize } from './data.ts';
import { SYNC_ASIDE_KEY, createSyncEngine, type StorageLike } from './engine.ts';
import { OWN_GAMES_KEY as GAMES } from '../utils/ownGames.ts';
import { IN_PROGRESS_KEYS } from '../utils/runOwner.ts';

const ACTIVITY = 'ctg_activity_v1';
const HISTORY = 'ctg_woodpecker_history_v1';
const STREAK = 'ctg_streak_best_v1';
const RACE = 'ctg_coordinates_best_v1';

const day = (sessions: number, correct = 0) => ({ sessions, ms: sessions * 1000, puzzles: correct, correct, wrong: 0 });
const cycle = (key: string, completedAt: number) => ({ key, completedAt, correct: 5, incorrect: 0, accuracy: 100, timeMs: 1000, puzzleCount: 10, difficulty: 'easy' });

describe('own games on the account', () => {
  const copy = (id: string, extra: Record<string, unknown> = {}) => ({
    players: { lichess: { user: 'Marko', checkedAt: 5 } },
    games: { [`lichess-${id}`]: [10, 1] },
    puzzles: [{ id: `lichess-${id}-34`, fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1', moves: 'g8f8 d1d8', played: 'Rd2', gain: 300, at: 10, vs: 'Ana', ...extra }],
  });
  it('are put together, solved in either copy, and saving the same again changes nothing', () => {
    assert.ok(SYNCED_KEYS.includes('ctg_own_games_v4'));
    const merged = mergeData('games', copy('a', { done: 1 }), copy('b'), 'combine') as { puzzles: Array<{ id: string; done?: number }> };
    assert.deepEqual(merged.puzzles.map((p) => [p.id, p.done ?? 0]), [['lichess-a-34', 1], ['lichess-b-34', 0]]);
    assert.equal(serialize(mergeData('games', merged, merged, 'reconcile')), serialize(merged));
    assert.equal(serialize(mergeData('games', copy('a'), null, 'reconcile')), serialize(copy('a')));
  });
});

describe('mergeData', () => {
  it('activity: combine adds the days up, reconcile keeps the larger number', () => {
    const a = { '2026-11-01': day(2, 10), '2026-11-02': day(1, 3) };
    const b = { '2026-11-01': day(3, 4), '2026-11-03': day(1, 1) };
    const sum = mergeData('activity', a, b, 'combine') as Record<string, { sessions: number; correct: number }>;
    assert.equal(sum['2026-11-01'].sessions, 5);
    assert.equal(sum['2026-11-01'].correct, 14);
    assert.deepEqual(Object.keys(sum), ['2026-11-01', '2026-11-02', '2026-11-03']);
    const max = mergeData('activity', a, b, 'reconcile') as Record<string, { sessions: number }>;
    assert.equal(max['2026-11-01'].sessions, 3);
  });
  it('activity: putting the same data together again changes nothing (reconcile)', () => {
    const a = { '2026-11-01': day(2, 10) };
    const once = mergeData('activity', a, a, 'reconcile');
    assert.equal(serialize(once), serialize(a));
    assert.equal(serialize(mergeData('activity', once, a, 'reconcile')), serialize(a));
  });
  it('activity: ignores junk days and fields', () => {
    const merged = mergeData('activity', { 'not-a-day': day(1), '2026-11-01': { sessions: 'x', ms: -5 } }, null, 'combine') as Record<string, Record<string, number>>;
    assert.deepEqual(Object.keys(merged), ['2026-11-01']);
    assert.equal(merged['2026-11-01'].sessions, 0);
    assert.equal(merged['2026-11-01'].ms, 0);
  });
  it('history: union by key, oldest first, no duplicates', () => {
    const merged = mergeData('history', [cycle('a:1', 30), cycle('b:1', 10)], [cycle('a:1', 30), cycle('c:1', 20)], 'combine') as Array<{ key: string }>;
    assert.deepEqual(merged.map((r) => r.key), ['b:1', 'c:1', 'a:1']);
  });
  it('bests: the larger number wins, for a number and for a map', () => {
    assert.equal(mergeData('best-number', 7, 12, 'combine'), 12);
    assert.equal(mergeData('best-number', null, 3, 'combine'), 3);
    assert.deepEqual(mergeData('best-map', { '60': 5, '180': 9 }, { '60': 8, '300': 2 }, 'combine'), { '180': 9, '300': 2, '60': 8 });
  });
  it('daily puzzles: a day solved on either side is solved, junk is dropped', () => {
    const merged = mergeData('daily', { '2026-12-07': 'failed', '2026-12-08': 'solved', bad: 'solved' }, { '2026-12-07': 'solved', '2026-12-06': 'x' }, 'reconcile');
    assert.deepEqual(merged, { '2026-12-07': 'solved', '2026-12-08': 'solved' });
  });

  it('xp: combine adds the guest\'s XP, reconcile keeps the larger, in either order', () => {
    const a = { total: 500, days: { '2026-12-08': 120 } };
    const b = { total: 300, days: { '2026-12-08': 40, '2026-12-07': 60 } };
    assert.deepEqual(mergeData('xp', a, b, 'combine'), { total: 800, days: { '2026-12-07': 60, '2026-12-08': 160 } });
    assert.deepEqual(mergeData('xp', a, b, 'reconcile'), { total: 500, days: { '2026-12-07': 60, '2026-12-08': 120 } });
    assert.deepEqual(serialize(mergeData('xp', b, a, 'reconcile')), serialize(mergeData('xp', a, b, 'reconcile')));
  });

  it('rating: the copy with more rated puzzles is kept, the same in either order', () => {
    const a = { rating: 1620, rd: 80, games: 30, peak: 1630, days: { '2026-12-08': 1620 }, ids: ['a'] };
    const b = { rating: 1500, rd: 300, games: 2, peak: 0, days: { '2026-12-01': 1500 }, ids: ['b'] };
    const m = mergeData('rating', a, b, 'combine') as { rating: number; ids: string[] };
    assert.equal(m.rating, 1620);
    assert.deepEqual([...m.ids].sort(), ['a', 'b']);
    assert.deepEqual(serialize(mergeData('rating', b, a, 'reconcile')), serialize(mergeData('rating', a, b, 'reconcile')));
    const c = { ...a, ids: ['c'] };
    assert.deepEqual(serialize(mergeData('rating', c, a, 'reconcile')), serialize(mergeData('rating', a, c, 'reconcile')));
  });

  it('serialize gives the same text whatever the order of the keys', () => {
    assert.equal(serialize({ b: 1, a: { d: 1, c: 2 } }), serialize({ a: { c: 2, d: 1 }, b: 1 }));
  });
});

describe('the sync client', () => {
  const session: AuthSession = { accessToken: 'tok', refreshToken: 'r', expiresAt: 9e9, userId: 'u1', email: 'a@b.c' };
  it('reads every key of the account', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const client = createSyncClient({
      url: 'https://x.supabase.co/', key: 'KEY',
      fetch: (async (url: string, init: RequestInit) => { calls.push({ url, init }); return Response.json([{ key: 'k1', value: { a: 1 } }, { key: 'k2', value: 5 }]); }) as unknown as typeof fetch,
    });
    const result = await client.fetchAll(session);
    assert.deepEqual(result, { ok: true, value: { k1: { a: 1 }, k2: 5 } });
    assert.equal(calls[0].url, 'https://x.supabase.co/rest/v1/user_data?select=key,value&user_id=eq.u1');
    assert.equal((calls[0].init.headers as Record<string, string>).Authorization, 'Bearer tok');
    assert.equal((calls[0].init.headers as Record<string, string>).apikey, 'KEY');
  });
  it('saves rows with an upsert', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const client = createSyncClient({ url: 'https://x.supabase.co', key: 'KEY', fetch: (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response(null, { status: 201 }); }) as unknown as typeof fetch });
    assert.deepEqual(await client.save(session, { k1: [1], k2: 2 }), { ok: true, value: true });
    assert.equal(calls[0].url, 'https://x.supabase.co/rest/v1/user_data?on_conflict=user_id,key');
    assert.equal(calls[0].init.method, 'POST');
    assert.match(String((calls[0].init.headers as Record<string, string>).Prefer), /merge-duplicates/);
    const rows = JSON.parse(String(calls[0].init.body)) as Array<{ user_id: string; key: string; value: unknown }>;
    assert.deepEqual(rows.map((r) => [r.user_id, r.key, r.value]), [['u1', 'k1', [1]], ['u1', 'k2', 2]]);
  });
  it('saving nothing makes no request', async () => {
    let called = false;
    const client = createSyncClient({ url: 'https://x.supabase.co', key: 'k', fetch: (async () => { called = true; return new Response(null); }) as unknown as typeof fetch });
    assert.equal((await client.save(session, {})).ok, true);
    assert.equal(called, false);
  });
  it('tells a missing table, an ended session and a network failure apart', async () => {
    const make = (response: () => Response | Promise<Response>) => createSyncClient({ url: 'https://x.supabase.co', key: 'k', fetch: (async () => response()) as unknown as typeof fetch });
    const missing = await make(() => Response.json({ message: 'relation does not exist' }, { status: 404 })).fetchAll(session);
    assert.ok(!missing.ok && /not set up/.test(missing.error));
    const ended = await make(() => Response.json({}, { status: 401 })).fetchAll(session);
    assert.ok(!ended.ok && ended.rejected === true);
    const offline = await make(() => { throw new Error('offline'); }).save(session, { a: 1 });
    assert.ok(!offline.ok && /reach/.test(offline.error));
  });
});

// ---- the engine, with a fake storage and a fake account ----

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  const storage: StorageLike = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
  return { storage, map };
}

function fakeAccount() {
  const rows = new Map<string, RemoteData>(); // userId -> key -> value
  const log: string[] = [];
  const failures = { read: false, save: false };
  const client = {
    async fetchAll(s: AuthSession) {
      log.push('read');
      if (failures.read) return { ok: false as const, error: 'Could not reach the server to read your results.' };
      return { ok: true as const, value: { ...(rows.get(s.userId) ?? {}) } };
    },
    async save(s: AuthSession, values: RemoteData) {
      log.push(`save:${Object.keys(values).sort().join(',')}`);
      if (failures.save) return { ok: false as const, error: 'Could not reach the server to save your results.' };
      // like jsonb: key order is not kept
      rows.set(s.userId, { ...(rows.get(s.userId) ?? {}), ...JSON.parse(JSON.stringify(values)) });
      return { ok: true as const, value: true as const };
    },
  } as unknown as SyncClient;
  return { rows, log, failures, client };
}

const user = (id: string): AuthSession => ({ accessToken: `tok-${id}`, refreshToken: 'r', expiresAt: 9e9, userId: id, email: `${id}@x.y` });

function setup(local: Record<string, unknown> = {}, session: AuthSession | null = user('u1')) {
  const store = fakeStorage(Object.fromEntries(Object.entries(local).map(([k, v]) => [k, JSON.stringify(v)])));
  const account = fakeAccount();
  let current = session;
  const engine = createSyncEngine({ client: account.client, storage: store.storage, getSession: () => current });
  return { ...store, ...account, engine, signIn: (s: AuthSession | null) => { current = s; } };
}

const read = (map: Map<string, string>, key: string) => JSON.parse(map.get(key) ?? 'null');

describe('the sync engine', () => {
  it('results made as a guest go to a new account, and stay here', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) }, [STREAK]: 9 });
    await t.engine.syncNow();
    assert.equal(t.engine.getState().status, 'saved');
    assert.deepEqual(t.rows.get('u1')?.[ACTIVITY], { '2026-11-01': day(2, 7) });
    assert.equal(t.rows.get('u1')?.[STREAK], 9);
    assert.deepEqual(read(t.map, ACTIVITY), { '2026-11-01': day(2, 7) });
    assert.equal(t.engine.hasUnsaved(), false);
  });

  it('an account that has results keeps only its own: what was done as a guest is not added to it', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) }, [RACE]: { '60': 44 }, [STREAK]: 30 });
    const mine = { [ACTIVITY]: { '2026-11-01': day(3, 1), '2026-10-31': day(1, 1) }, [RACE]: { '60': 9 } };
    t.rows.set('u1', mine);
    await t.engine.syncNow();
    assert.deepEqual(read(t.map, ACTIVITY), mine[ACTIVITY]);
    assert.deepEqual(read(t.map, RACE), { '60': 9 }, 'not even a better one');
    assert.equal(t.map.get(STREAK), undefined);
    assert.deepEqual(t.rows.get('u1'), mine, 'the account is as it was left');
    assert.deepEqual(t.log, ['read'], 'and nothing was written to it');
    assert.equal(t.map.get(SYNC_ASIDE_KEY), undefined, 'nothing of the guest is left');
    // Playing on belongs to the account, and is saved.
    t.map.set(STREAK, '5');
    await t.engine.syncNow();
    assert.equal(t.rows.get('u1')?.[STREAK], 5);
  });

  it('what a guest did goes to a new account once, however often it is synced', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) } });
    for (let i = 0; i < 3; i++) await t.engine.syncNow();
    assert.deepEqual(read(t.map, ACTIVITY), { '2026-11-01': day(2, 7) });
    assert.deepEqual(t.rows.get('u1')?.[ACTIVITY], { '2026-11-01': day(2, 7) });
    assert.deepEqual(t.log.filter((line) => line.startsWith('save')), [`save:${ACTIVITY}`]);
  });

  it('the games a guest searched go with them to an account with no player yet, and never take the place of its own', async () => {
    const games = (name: string) => ({ players: { lichess: { user: name, checkedAt: 5 } }, games: { 'lichess-abcd1234': [5, 1] }, puzzles: [] });
    const none = setup({ [GAMES]: games('ana') });
    none.rows.set('u1', { [STREAK]: 4 });
    await none.engine.syncNow();
    assert.equal(read(none.map, GAMES).players.lichess.user, 'ana');
    const other = setup({ [GAMES]: games('somebody') });
    other.rows.set('u1', { [GAMES]: games('ana') });
    await other.engine.syncNow();
    assert.equal(read(other.map, GAMES).players.lichess.user, 'ana');
    assert.equal((other.rows.get('u1')?.[GAMES] as { players: { lichess: { user: string } } }).players.lichess.user, 'ana');
  });

  it('a new account goes on with the run a guest had not finished; an account with results does not', async () => {
    const [cycleKey, runKey] = IN_PROGRESS_KEYS;
    const fresh = setup({ [cycleKey]: { at: 3 }, [runKey]: { score: 7 } });
    await fresh.engine.syncNow();
    assert.deepEqual([read(fresh.map, cycleKey), read(fresh.map, runKey)], [{ at: 3 }, { score: 7 }]);
    assert.equal(fresh.rows.get('u1'), undefined, 'a run is not a result: it stays on the device');
    const known = setup({ [cycleKey]: { at: 3 }, [runKey]: { score: 7 } });
    known.rows.set('u1', { [STREAK]: 12 });
    await known.engine.syncNow();
    assert.deepEqual([known.map.get(cycleKey), known.map.get(runKey)], [undefined, undefined]);
    // The runs of the account itself are left alone.
    known.map.set(runKey, '{"score":2}');
    await known.engine.syncNow();
    assert.equal(known.map.get(runKey), '{"score":2}');
  });

  it('a new device gets the results of the account and says so (version)', async () => {
    const t = setup();
    t.rows.set('u1', { [HISTORY]: [cycle('a:1', 5)], [STREAK]: 12 });
    const before = t.engine.getState().version;
    await t.engine.syncNow();
    assert.equal(read(t.map, STREAK), 12);
    assert.equal(read(t.map, HISTORY).length, 1);
    assert.equal(t.engine.getState().version, before + 1);
    assert.deepEqual(t.log, ['read']);
  });

  it('a result made after the sync is saved by the next one (and only that key)', async () => {
    const t = setup({ [STREAK]: 3 });
    await t.engine.syncNow();
    assert.equal(t.engine.hasUnsaved(), false);
    t.map.set(STREAK, '8');
    assert.equal(t.engine.hasUnsaved(), true);
    t.log.length = 0;
    await t.engine.syncNow();
    assert.deepEqual(t.log, ['read', `save:${STREAK}`]);
    assert.equal(t.rows.get('u1')?.[STREAK], 8);
    assert.equal(t.engine.hasUnsaved(), false);
  });

  it('a better result from another device arrives, and a worse one never replaces the local best', async () => {
    const t = setup({ [STREAK]: 10 });
    await t.engine.syncNow();
    t.rows.set('u1', { ...t.rows.get('u1'), [STREAK]: 15 });
    await t.engine.syncNow();
    assert.equal(read(t.map, STREAK), 15);
    t.rows.set('u1', { ...t.rows.get('u1'), [STREAK]: 4 });
    await t.engine.syncNow();
    assert.equal(read(t.map, STREAK), 15);
    assert.equal(t.rows.get('u1')?.[STREAK], 15, 'the account is brought back up to the best too');
  });

  it('when saving fails nothing is lost, and trying again does not count results twice', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) } });
    t.failures.save = true;
    await t.engine.syncNow();
    assert.equal(t.engine.getState().status, 'error');
    assert.match(t.engine.getState().error, /save/);
    assert.equal(t.engine.hasUnsaved(), true);
    t.map.set(STREAK, '3'); // played as the new account meanwhile
    t.failures.save = false;
    for (let i = 0; i < 2; i++) await t.engine.syncNow();
    assert.equal(t.engine.getState().status, 'saved');
    assert.deepEqual([read(t.map, ACTIVITY)['2026-11-01'].sessions, read(t.map, STREAK)], [2, 3]);
    assert.deepEqual([(t.rows.get('u1')?.[ACTIVITY] as Record<string, { sessions: number }>)['2026-11-01'].sessions, t.rows.get('u1')?.[STREAK]], [2, 3]);
    assert.equal(t.engine.hasUnsaved(), false);
  });

  it('when the account can not be read, what is played meanwhile is the account\'s and what the guest did is still not', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) }, [STREAK]: 30 });
    t.rows.set('u1', { [ACTIVITY]: { '2026-11-01': day(3, 1) }, [STREAK]: 4 });
    t.failures.read = true;
    await t.engine.syncNow();
    assert.equal(t.engine.getState().status, 'error');
    assert.equal(t.engine.hasUnsaved(), true, 'it is tried again');
    t.map.set(STREAK, '9');
    t.failures.read = false;
    await t.engine.syncNow();
    assert.deepEqual([read(t.map, STREAK), t.rows.get('u1')?.[STREAK]], [9, 9]);
    assert.equal(read(t.map, ACTIVITY)['2026-11-01'].sessions, 3);
  });

  it('signing out before the account could be read gives the guest everything back', async () => {
    const run = IN_PROGRESS_KEYS[1];
    const t = setup({ [STREAK]: 30, [run]: { score: 7 } });
    t.failures.read = true;
    await t.engine.syncNow();
    assert.equal(t.map.get(STREAK), undefined);
    t.signIn(null);
    t.engine.becomeGuest();
    assert.deepEqual([read(t.map, STREAK), read(t.map, run)], [30, { score: 7 }]);
    assert.deepEqual([t.map.get(SYNC_ASIDE_KEY), t.map.get('ctg_sync_v1')], [undefined, undefined]);
    // and it still goes to the new account at the next try
    t.failures.read = false;
    t.signIn(user('u1'));
    await t.engine.syncNow();
    assert.equal(t.rows.get('u1')?.[STREAK], 30);
  });

  it('signing out: what is on the account is removed from this browser', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) }, [STREAK]: 9 });
    await t.engine.syncNow();
    t.signIn(null);
    t.engine.becomeGuest();
    for (const key of SYNCED_KEYS) assert.equal(t.map.get(key), undefined, key);
    assert.equal(t.map.get('ctg_sync_v1'), undefined);
    assert.equal(t.engine.getState().status, 'off');
    // the account still has everything
    assert.equal(t.rows.get('u1')?.[STREAK], 9);
  });

  it('signing out puts the runs that are not finished aside: the next person does not see them, their owner goes on with them', async () => {
    const [cycleKey, runKey] = IN_PROGRESS_KEYS;
    const t = setup({ [STREAK]: 9 });
    await t.engine.syncNow();
    t.map.set(cycleKey, '{"id":"mine","currentPuzzleIndex":3}');
    t.map.set(runKey, '{"seed":7,"streak":4}');
    t.signIn(null);
    t.engine.becomeGuest();
    assert.deepEqual([t.map.get(cycleKey), t.map.get(runKey)], [undefined, undefined], 'a guest starts from nothing');
    // The guest starts a set of their own, and another account signs in and out: neither gets the first one.
    t.map.set(cycleKey, '{"id":"guest"}');
    t.rows.set('u2', { [STREAK]: 2 });
    t.signIn(user('u2'));
    await t.engine.syncNow();
    assert.equal(t.map.get(cycleKey), undefined);
    t.signIn(null);
    t.engine.becomeGuest();
    // The owner is back, even when the account can not be read just now.
    t.failures.read = true;
    t.signIn(user('u1'));
    const before = t.engine.getState().version;
    await t.engine.syncNow();
    assert.deepEqual([read(t.map, cycleKey), read(t.map, runKey)], [{ id: 'mine', currentPuzzleIndex: 3 }, { seed: 7, streak: 4 }]);
    assert.ok(t.engine.getState().version > before, 'the pages are told');
    t.failures.read = false;
    await t.engine.syncNow();
    assert.equal(read(t.map, cycleKey).id, 'mine');
    assert.deepEqual([t.engine.hasUnsaved(), t.map.get(SYNC_ASIDE_KEY)], [false, undefined]);
    // And again: every sign-out keeps them.
    t.map.set(cycleKey, '{"id":"mine","currentPuzzleIndex":8}');
    t.signIn(null);
    t.engine.becomeGuest();
    t.signIn(user('u1'));
    await t.engine.syncNow();
    assert.equal(read(t.map, cycleKey).currentPuzzleIndex, 8);
  });

  it('a set that was played on after the sign-out, in a tab that was still open, comes back as it is now', async () => {
    const [cycleKey] = IN_PROGRESS_KEYS;
    const t = setup({ [STREAK]: 9 });
    await t.engine.syncNow();
    t.map.set(cycleKey, '{"id":"mine","currentPuzzleIndex":3}');
    t.signIn(null);
    t.engine.becomeGuest();
    t.map.set(cycleKey, '{"id":"mine","currentPuzzleIndex":5}');
    t.signIn(user('u1'));
    await t.engine.syncNow();
    assert.equal(read(t.map, cycleKey).currentPuzzleIndex, 5);
  });

  it('signing out with results that could not be saved keeps them for that account, and another account does not get them', async () => {
    const t = setup({ [STREAK]: 9 });
    await t.engine.syncNow();
    t.map.set(STREAK, '20'); // a new record that was not saved
    t.map.set(RACE, JSON.stringify({ '60': 3 })); // another one
    t.signIn(null);
    t.engine.becomeGuest();
    // The guest starts from nothing, and the results wait for their owner.
    assert.deepEqual([t.map.get(STREAK), t.map.get(RACE)], [undefined, undefined]);
    assert.equal(JSON.parse(t.map.get(SYNC_ASIDE_KEY)!).u1[STREAK], '20');
    t.map.set(STREAK, '2'); // the guest plays
    // someone else signs in on this browser: they get nothing of it
    t.rows.set('u2', { [STREAK]: 4 });
    t.signIn(user('u2'));
    await t.engine.syncNow();
    assert.equal(t.rows.get('u2')?.[STREAK], 4);
    assert.equal(t.rows.get('u2')?.[RACE], undefined);
    assert.equal(read(t.map, STREAK), 4, 'this browser shows the second account\'s own result');
    assert.equal(t.rows.get('u1')?.[STREAK], 9, 'the first account is not touched yet');
    // the first account signs in again and gets its results back
    t.signIn(null);
    t.engine.becomeGuest();
    t.signIn(user('u1'));
    await t.engine.syncNow();
    assert.equal(t.rows.get('u1')?.[STREAK], 20);
    assert.deepEqual(t.rows.get('u1')?.[RACE], { '60': 3 });
    assert.equal(read(t.map, STREAK), 20);
    assert.equal(t.map.get(SYNC_ASIDE_KEY), undefined, 'nothing is left aside');
  });

  it('changing the account does not add the first account\'s activity to the second one, however often it is done', async () => {
    const t = setup();
    t.rows.set('u1', { [ACTIVITY]: { '2026-11-01': day(3, 30) } });
    t.rows.set('u2', { [ACTIVITY]: { '2026-11-01': day(2, 20) } });
    await t.engine.syncNow();
    for (let round = 0; round < 3; round++) {
      // the first account plays one more run, and signs out before it could be saved (a slow account)
      t.map.set(ACTIVITY, JSON.stringify({ '2026-11-01': day(4 + round, 40 + round) }));
      t.signIn(null);
      t.engine.becomeGuest();
      t.signIn(user('u2'));
      await t.engine.syncNow();
      assert.deepEqual(read(t.map, ACTIVITY), { '2026-11-01': day(2, 20) }, `second account, round ${round}`);
      assert.deepEqual(t.rows.get('u2')?.[ACTIVITY], { '2026-11-01': day(2, 20) });
      t.signIn(null);
      t.engine.becomeGuest();
      t.signIn(user('u1'));
      await t.engine.syncNow();
      assert.deepEqual(t.rows.get('u1')?.[ACTIVITY], { '2026-11-01': day(4 + round, 40 + round) }, `first account, round ${round}`);
    }
  });

  it('signing out with unsaved results and signing in to the SAME account again does not count anything twice', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) } });
    await t.engine.syncNow();
    // 3 more puzzles solved, not on the account yet
    t.map.set(ACTIVITY, JSON.stringify({ '2026-11-01': day(5, 10) }));
    t.signIn(null);
    t.engine.becomeGuest();
    t.signIn(user('u1'));
    await t.engine.syncNow();
    assert.deepEqual(read(t.map, ACTIVITY), { '2026-11-01': day(5, 10) });
    assert.deepEqual(t.rows.get('u1')?.[ACTIVITY], { '2026-11-01': day(5, 10) });
    // and again: sign out, sign in, nothing is added each time
    for (let i = 0; i < 3; i++) {
      t.map.set(ACTIVITY, JSON.stringify({ '2026-11-01': day(5 + i + 1, 10 + i + 1) }));
      t.signIn(null);
      t.engine.becomeGuest();
      t.signIn(user('u1'));
      await t.engine.syncNow();
    }
    assert.deepEqual(read(t.map, ACTIVITY), { '2026-11-01': day(8, 13) });
    assert.deepEqual(t.rows.get('u1')?.[ACTIVITY], { '2026-11-01': day(8, 13) });
  });

  it('signing out while the results are still being saved does not count them twice at the next sign-in', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) } });
    await t.engine.syncNow();
    t.map.set(ACTIVITY, JSON.stringify({ '2026-11-01': day(5, 10) }));
    // a slow account: the save is still on its way when the visitor signs out
    const realSave = t.client.save.bind(t.client);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    (t.client as { save: typeof t.client.save }).save = async (s, v, o) => { await gate; return realSave(s, v, o); };
    const running = t.engine.syncNow();
    await new Promise((resolve) => setTimeout(resolve, 0));
    t.signIn(null);
    t.engine.becomeGuest();
    release();
    await running;
    t.signIn(user('u1'));
    await t.engine.syncNow();
    assert.deepEqual(read(t.map, ACTIVITY), { '2026-11-01': day(5, 10) });
    assert.deepEqual(t.rows.get('u1')?.[ACTIVITY], { '2026-11-01': day(5, 10) });
  });

  it('another account signing in on a browser that was not signed out cleanly does not get the first account\'s results', async () => {
    const t = setup({ [ACTIVITY]: { '2026-11-01': day(2, 7) } });
    await t.engine.syncNow();
    t.signIn(user('u2'));
    await t.engine.syncNow();
    assert.equal(t.map.get(ACTIVITY), undefined);
    assert.equal(t.rows.get('u2')?.[ACTIVITY], undefined);
    assert.ok(t.rows.get('u1')?.[ACTIVITY]);
  });

  it('a result written while the account is being written is kept, and saved next time', async () => {
    const t = setup({ [STREAK]: 3 });
    await t.engine.syncNow();
    t.map.set(STREAK, '5'); // a record that has to be saved
    t.rows.set('u1', { ...t.rows.get('u1'), [RACE]: { '60': 2 } });
    const original = t.client.save.bind(t.client);
    (t.client as { save: unknown }).save = async (s: AuthSession, values: RemoteData) => {
      const result = await original(s, values);
      t.map.set(STREAK, '11'); // an even better record is set while waiting
      return result;
    };
    await t.engine.syncNow();
    assert.equal(read(t.map, STREAK), 11, 'the new record is not overwritten');
    assert.deepEqual(read(t.map, RACE), { '60': 2 }, 'the other device\'s result arrived');
    assert.equal(t.engine.hasUnsaved(), true, 'the new record still has to be saved');
    (t.client as { save: unknown }).save = original;
    await t.engine.syncNow();
    assert.equal(t.rows.get('u1')?.[STREAK], 11);
    assert.equal(t.engine.hasUnsaved(), false);
  });

  // Two tabs of the same browser share the storage (and each has its own engine). Both hear about a sign-in a moment apart.
  describe('two tabs at the same time', () => {
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    /** A mutex like the browser's Web Locks: one holder at a time, the others wait their turn. */
    function mutex() {
      let tail: Promise<unknown> = Promise.resolve();
      return <T>(fn: () => Promise<T>): Promise<T> => {
        const run = tail.then(fn, fn);
        tail = run.catch(() => undefined);
        return run;
      };
    }
    function twoTabs(local: Record<string, unknown>, remote: RemoteData, withLock: boolean) {
      const store = fakeStorage(Object.fromEntries(Object.entries(local).map(([k, v]) => [k, JSON.stringify(v)])));
      const rows: RemoteData = JSON.parse(JSON.stringify(remote));
      const client = {
        async fetchAll() { await sleep(4); return { ok: true as const, value: JSON.parse(JSON.stringify(rows)) }; },
        async save(_s: AuthSession, values: RemoteData) { await sleep(4); Object.assign(rows, JSON.parse(JSON.stringify(values))); return { ok: true as const, value: true as const }; },
      } as unknown as SyncClient;
      const lock = withLock ? mutex() : undefined;
      const tabs = [0, 1].map(() => createSyncEngine({ client, storage: store.storage, getSession: () => user('u1'), lock }));
      return { ...store, rows, tabs };
    }
    const sessionsOf = (value: unknown) => (value as Record<string, { sessions: number }>)['2026-11-01'].sessions;

    for (const gap of [0, 1, 2, 3, 5, 8, 12]) {
      it(`signing in again (nothing in this browser, results on the account) counts them once, second tab ${gap} ms later`, async () => {
        for (const withLock of [false, true]) {
          const t = twoTabs({}, { [ACTIVITY]: { '2026-11-01': day(4, 30) } }, withLock);
          const first = t.tabs[0].syncNow();
          await sleep(gap);
          const second = t.tabs[1].syncNow();
          await Promise.all([first, second]);
          await t.tabs[0].syncNow();
          assert.equal(sessionsOf(t.rows[ACTIVITY]), 4, `account (lock: ${withLock})`);
          assert.equal(sessionsOf(read(t.map, ACTIVITY)), 4, `this browser (lock: ${withLock})`);
        }
      });
      it(`results made as a guest go to a new account once, and not to one with results, however the two tabs overlap (${gap} ms)`, async () => {
        for (const [remote, sessions] of [[{}, 2], [{ [ACTIVITY]: { '2026-11-01': day(3, 1) } }, 3]] as [RemoteData, number][]) {
          const t = twoTabs({ [ACTIVITY]: { '2026-11-01': day(2, 7) } }, remote, true);
          const first = t.tabs[0].syncNow();
          await sleep(gap);
          const second = t.tabs[1].syncNow();
          await Promise.all([first, second]);
          assert.equal(sessionsOf(t.rows[ACTIVITY]), sessions);
          assert.equal(sessionsOf(read(t.map, ACTIVITY)), sessions);
        }
      });
    }
  });

  it('nothing happens without a signed-in visitor', async () => {
    const t = setup({ [STREAK]: 3 }, null);
    await t.engine.syncNow();
    assert.deepEqual(t.log, []);
    assert.equal(t.engine.hasUnsaved(), false);
  });

  it('fingerprint tells different texts apart', () => {
    assert.notEqual(fingerprint('{"a":1}'), fingerprint('{"a":2}'));
    assert.equal(fingerprint(null), '');
  });
});
