// What the visitor did with the daily puzzle, remembered in this browser for the day.
import { Chess } from 'chess.js';

export type DailyResult = 'solved' | 'failed';
export const DAILY_STORAGE_KEY = 'ctg_daily_v1';

export function parseDailyStore(raw: string | null): Record<string, DailyResult> {
  try {
    const data = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out: Record<string, DailyResult> = {};
    for (const [day, value] of Object.entries(data)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && (value === 'solved' || value === 'failed')) out[day] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function loadDailyResult(day: string): DailyResult | null {
  try {
    return parseDailyStore(localStorage.getItem(DAILY_STORAGE_KEY))[day] ?? null;
  } catch {
    return null;
  }
}

/** Keeps the last 60 days only, so the entry never grows without end. */
export function saveDailyResult(day: string, result: DailyResult): void {
  try {
    const store = parseDailyStore(localStorage.getItem(DAILY_STORAGE_KEY));
    store[day] = result;
    const kept = Object.keys(store).sort().slice(-60);
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(Object.fromEntries(kept.map((d) => [d, store[d]]))));
  } catch {
    // storage blocked: nothing to remember
  }
}

/** The side the player moves for: the puzzle's FEN is before the opponent's setup move. */
export function sideToPlay(fen: string): 'White' | 'Black' {
  return new Chess(fen).turn() === 'w' ? 'Black' : 'White';
}
