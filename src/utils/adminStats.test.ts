import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dailyRows, funnelTotals, instagramDays, instagramTotal, newAccountsSince, sourceRows, type AdminUser, type CountRow } from './adminStats.ts';

const NOW = Date.UTC(2026, 11, 9, 12);
const rows: CountRow[] = [
  { day: '2026-12-09', event: 'visit', source: 'instagram', n: 10 },
  { day: '2026-12-09', event: 'solved', source: 'instagram', n: 4 },
  { day: '2026-12-09', event: 'visit', source: 'direct', n: 3 },
  { day: '2026-12-08', event: 'visit', source: 'instagram', n: 5 },
  { day: '2026-12-01', event: 'visit', source: 'google', n: 7 },
  { day: '2026-12-09', event: 'nonsense', source: 'direct', n: 99 },
];
const user = (created_at: string): AdminUser => ({ email: 'a@b.c', name: 'A', tier: 'free', created_at, last_sign_in_at: null, last_active: null, puzzles: 0, correct: 0, wrong: 0, xp: 0 });

describe('admin stats', () => {
  it('sums the period: today only, or the last 7 days', () => {
    assert.deepEqual(funnelTotals(rows, 1, NOW), { visit: 13, open: 0, solved: 4, prompt: 0, signup: 0 });
    assert.equal(funnelTotals(rows, 7, NOW).visit, 18);
    assert.equal(funnelTotals(rows, 30, NOW).visit, 25);
  });
  it('one row per source, most visits first', () => {
    assert.deepEqual(sourceRows(rows, 7, NOW).map((r) => [r.source, r.visit, r.solved]), [['instagram', 15, 4], ['direct', 3, 0]]);
  });
  it('every day of the period with its new accounts', () => {
    const users = [user('2026-12-09T08:00:00Z'), user('2026-12-08T23:00:00Z'), user('2026-11-01T00:00:00Z')];
    const days = dailyRows(rows, users, 3, NOW);
    assert.deepEqual(days.map((d) => [d.day, d.visit, d.accounts]), [['2026-12-09', 13, 1], ['2026-12-08', 5, 1], ['2026-12-07', 0, 0]]);
    assert.equal(newAccountsSince(users, 7, NOW), 2);
  });
  it('visits from Instagram: totals and day by day', () => {
    assert.equal(instagramTotal(rows, 1, NOW), 10);
    assert.equal(instagramTotal(rows, 7, NOW), 15);
    assert.deepEqual(instagramDays(rows, 3, NOW), [{ day: '2026-12-09', visits: 10 }, { day: '2026-12-08', visits: 5 }, { day: '2026-12-07', visits: 0 }]);
  });
});
