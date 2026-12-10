// How each tactical motif goes for this player: puzzles solved right and wrong per motif (src/utils/motifs.ts), from
// every mode that plays Lichess puzzles (Woodpecker, Streak, Survival, the daily puzzle). Saved in the browser and on
// the account (src/sync/data.ts), shown on the Dashboard with a button to train the weakest motif.

import { MOTIFS, type Motif } from './motifs.ts';

export const MOTIF_STATS_KEY = 'ctg_motif_stats_v1';
export const MOTIF_STATS_EVENT = 'ctg-motif-stats';

/** Right (c) and wrong (w) per motif. */
export type MotifStats = Partial<Record<Motif, { c: number; w: number }>>;

const KNOWN = new Set<string>(MOTIFS.map((m) => m.value));

function whole(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Reads a stored value, keeping only known motifs and whole counts. */
export function parseMotifStats(value: unknown): MotifStats {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: MotifStats = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!KNOWN.has(key) || !entry || typeof entry !== 'object') continue;
    const e = entry as { c?: unknown; w?: unknown };
    const c = whole(e.c);
    const w = whole(e.w);
    if (c + w > 0) out[key as Motif] = { c, w };
  }
  return out;
}

/** The stats after one puzzle: every known motif among its themes counts it once. */
export function addMotifResult(stats: MotifStats, themes: readonly string[], correct: boolean): MotifStats {
  const out: MotifStats = { ...stats };
  for (const theme of new Set(themes)) {
    if (!KNOWN.has(theme)) continue;
    const prev = out[theme as Motif] ?? { c: 0, w: 0 };
    out[theme as Motif] = correct ? { c: prev.c + 1, w: prev.w } : { c: prev.c, w: prev.w + 1 };
  }
  return out;
}

/**
 * Two copies put together: "combine" (a guest's results joining the account's) adds them up; "reconcile" (two copies
 * of the same account) takes the larger count of each, so merging the same data twice changes nothing.
 */
export function mergeMotifStats(a: unknown, b: unknown, mode: 'combine' | 'reconcile'): MotifStats {
  const x = parseMotifStats(a);
  const y = parseMotifStats(b);
  const out: MotifStats = {};
  for (const m of MOTIFS) {
    const p = x[m.value];
    const q = y[m.value];
    if (!p && !q) continue;
    const pc = p?.c ?? 0, pw = p?.w ?? 0, qc = q?.c ?? 0, qw = q?.w ?? 0;
    out[m.value] = mode === 'combine' ? { c: pc + qc, w: pw + qw } : { c: Math.max(pc, qc), w: Math.max(pw, qw) };
  }
  return out;
}

export interface MotifRow {
  motif: Motif;
  label: string;
  solved: number;
  missed: number;
  /** Share solved, 0-100. */
  accuracy: number;
}

/** Motifs played at least `minPlayed` times, weakest (lowest accuracy, then most missed) first. */
export function motifRows(stats: MotifStats, minPlayed = 3): MotifRow[] {
  const rows: MotifRow[] = [];
  for (const m of MOTIFS) {
    const s = stats[m.value];
    if (!s || s.c + s.w < minPlayed) continue;
    rows.push({ motif: m.value, label: m.label, solved: s.c, missed: s.w, accuracy: Math.round((s.c / (s.c + s.w)) * 100) });
  }
  return rows.sort((a, b) => a.accuracy - b.accuracy || b.missed - a.missed);
}

export function loadMotifStats(): MotifStats {
  try {
    return parseMotifStats(JSON.parse(localStorage.getItem(MOTIF_STATS_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

/** Counts one puzzle (no-op when none of its themes is a known motif). */
export function recordMotifResult(themes: readonly string[] | undefined, correct: boolean): void {
  if (!themes || !themes.some((t) => KNOWN.has(t))) return;
  try {
    localStorage.setItem(MOTIF_STATS_KEY, JSON.stringify(addMotifResult(loadMotifStats(), themes, correct)));
    window.dispatchEvent(new Event(MOTIF_STATS_EVENT));
  } catch {
    // Storage full or blocked: the stats are a nice-to-have.
  }
}
