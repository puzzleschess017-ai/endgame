// Sums for the stats page (/admin), from what admin_overview (supabase/schema.sql) returns.

export type CountEvent = 'visit' | 'open' | 'solved' | 'prompt' | 'signup';

export interface CountRow {
  day: string;
  event: string;
  source: string;
  n: number;
}

export interface AdminUser {
  email: string;
  name: string | null;
  tier: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  last_active: string | null;
  puzzles: number;
  correct: number;
  wrong: number;
  xp: number;
}

export interface Overview {
  counts: CountRow[];
  users: AdminUser[];
}

export type Totals = Record<CountEvent, number>;

const EVENTS: CountEvent[] = ['visit', 'open', 'solved', 'prompt', 'signup'];
const empty = (): Totals => ({ visit: 0, open: 0, solved: 0, prompt: 0, signup: 0 });

/** "YYYY-MM-DD" in UTC, `back` days before `now`. */
export function utcDay(now: number, back = 0): string {
  return new Date(now - back * 86_400_000).toISOString().slice(0, 10);
}

/** The first day of a period of `days` days that ends today (1 = today only). */
export function firstDay(days: number, now: number = Date.now()): string {
  return utcDay(now, Math.max(1, days) - 1);
}

function inPeriod(rows: CountRow[], days: number, now: number): CountRow[] {
  const from = firstDay(days, now);
  return rows.filter((row) => row.day >= from && (EVENTS as string[]).includes(row.event));
}

export function funnelTotals(rows: CountRow[], days: number, now: number = Date.now()): Totals {
  const totals = empty();
  for (const row of inPeriod(rows, days, now)) totals[row.event as CountEvent] += row.n;
  return totals;
}

/** One row per source, most visits first. */
export function sourceRows(rows: CountRow[], days: number, now: number = Date.now()): (Totals & { source: string })[] {
  const by = new Map<string, Totals>();
  for (const row of inPeriod(rows, days, now)) {
    const t = by.get(row.source) ?? empty();
    t[row.event as CountEvent] += row.n;
    by.set(row.source, t);
  }
  return [...by.entries()].map(([source, t]) => ({ source, ...t })).sort((a, b) => b.visit - a.visit || a.source.localeCompare(b.source));
}

export function newAccountsSince(users: AdminUser[], days: number, now: number = Date.now()): number {
  const from = firstDay(days, now);
  return users.filter((u) => u.created_at && u.created_at.slice(0, 10) >= from).length;
}

/** Every day of the period, newest first, with the new accounts of that day. */
export function dailyRows(rows: CountRow[], users: AdminUser[], days: number, now: number = Date.now()): (Totals & { day: string; accounts: number })[] {
  const out: (Totals & { day: string; accounts: number })[] = [];
  for (let back = 0; back < Math.max(1, days); back++) {
    const day = utcDay(now, back);
    const t = empty();
    for (const row of rows) if (row.day === day && (EVENTS as string[]).includes(row.event)) t[row.event as CountEvent] += row.n;
    out.push({ day, ...t, accounts: users.filter((u) => u.created_at?.slice(0, 10) === day).length });
  }
  return out;
}

/** Visits from Instagram in a period of `days` days that ends today. */
export function instagramTotal(rows: CountRow[], days: number, now: number = Date.now()): number {
  return sourceRows(rows, days, now).find((r) => r.source === 'instagram')?.visit ?? 0;
}

/** Visits from Instagram for each of the last `days` days, newest first. */
export function instagramDays(rows: CountRow[], days: number, now: number = Date.now()): { day: string; visits: number }[] {
  const out: { day: string; visits: number }[] = [];
  for (let back = 0; back < days; back++) {
    const day = utcDay(now, back);
    out.push({ day, visits: rows.filter((r) => r.day === day && r.event === 'visit' && r.source === 'instagram').reduce((a, r) => a + r.n, 0) });
  }
  return out;
}
