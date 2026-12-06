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

export function loadDailyResult(day: string, key: string = DAILY_STORAGE_KEY): DailyResult | null {
  try {
    return parseDailyStore(localStorage.getItem(key))[day] ?? null;
  } catch {
    return null;
  }
}

/** Keeps the last 60 days only, so the entry never grows without end. */
export function saveDailyResult(day: string, result: DailyResult, key: string = DAILY_STORAGE_KEY): void {
  try {
    const store = parseDailyStore(localStorage.getItem(key));
    store[day] = result;
    const kept = Object.keys(store).sort().slice(-60);
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(kept.map((d) => [d, store[d]]))));
  } catch {
    // storage blocked: nothing to remember
  }
}

/** The side the player moves for: the puzzle's FEN is before the opponent's setup move. */
export function sideToPlay(fen: string): 'White' | 'Black' {
  return new Chess(fen).turn() === 'w' ? 'Black' : 'White';
}

export interface FinalPosition {
  fen: string;
  lastMove?: [string, string];
  /** The side in check (checkmated) at the end, if any. */
  check: 'white' | 'black' | false;
  orientation: 'white' | 'black';
}

/** The position after the whole solution: what someone who already solved the puzzle sees. */
export function finalPosition(fen: string, moves: string[]): FinalPosition {
  const chess = new Chess(fen);
  const orientation = chess.turn() === 'w' ? 'black' : 'white';
  let last: [string, string] | undefined;
  for (const uci of moves) {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] as 'q' | 'r' | 'b' | 'n' | undefined });
    last = [uci.slice(0, 2), uci.slice(2, 4)];
  }
  return { fen: chess.fen(), lastMove: last, check: chess.inCheck() ? (chess.turn() === 'w' ? 'white' : 'black') : false, orientation };
}

/** "5h 12m" (or "12m") until the next UTC midnight, when the next daily puzzle comes. */
export function untilNextPuzzle(now: Date): string {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const minutes = Math.max(1, Math.ceil((next - now.getTime()) / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const DAILY_SHARE_URL = 'https://www.chesstacticsguide.com/daily';

/**
 * The text "Share" copies after the daily puzzle, like a Wordle result: the date, how it went, and the link.
 * `firstTry` is true / false when it is known, null when the puzzle was solved earlier and that is not known.
 */
export function dailyShareText(day: string, result: DailyResult, firstTry: boolean | null): string {
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const line =
    result === 'solved'
      ? firstTry === true
        ? '✅ Mate in 2, solved on the first try'
        : firstTry === false
          ? '✅ Mate in 2, solved after a miss'
          : '✅ Mate in 2, solved'
      : '❌ Mate in 2, missed it today';
  return `♟️ Chess Tactics Guide daily puzzle, ${date}\n${line}\nCan you find it? ${DAILY_SHARE_URL}`;
}

/** The daily blindfold puzzle (/blindfold/daily) is remembered apart from the daily puzzle. */
export const DAILY_BLINDFOLD_STORAGE_KEY = 'ctg_daily_blindfold_v1';
export const DAILY_BLINDFOLD_SHARE_URL = 'https://www.chesstacticsguide.com/blindfold/daily';

/** The text "Share" copies after the daily blindfold puzzle. */
export function dailyBlindfoldShareText(day: string, result: DailyResult): string {
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const line = result === 'solved' ? '✅ Blindfold mate in 1, solved without seeing the pieces' : '❌ Blindfold mate in 1, missed it today';
  return `♟️ Chess Tactics Guide daily blindfold puzzle, ${date}\n${line}\nCan you find it? ${DAILY_BLINDFOLD_SHARE_URL}`;
}
