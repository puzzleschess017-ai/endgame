// Woodpecker sets put away to go on with later (Premium, as many as the player likes): which puzzles, how far, and the cycles done.
// They are results like any other (src/sync/data.ts), so they are on the account and go on on every device. A puzzle of the database is kept
// by its id alone (five letters; POST /api/puzzles/set gives the puzzles back), so a set of 1000 takes a few kB; those of the player's own games are kept whole.
// The set being played stays where it was (utils/chessHelpers.ts); one that is saved gets its place written here now and then. No React.
import type { CycleResult, Puzzle, PuzzleAttempt, SessionStatus, TrainingConfig, TrainingSession } from '../types';

export const SAVED_SETS_KEY = 'ctg_woodpecker_sets_v1';
/** The account keeps at most 200 kB for each kind of result (supabase/schema.sql). */
export const SAVED_SETS_BYTES = 170_000;
const ID_LENGTH = 5;
/** A deleted set is remembered this long, so that another device does not bring it back. */
const GONE_KEPT_MS = 120 * 24 * 60 * 60_000;
const GONE_KEPT = 200;

export interface SavedSet {
  id: string;
  /** When its place was last written (ms): of two copies the newer one stays. */
  at: number;
  config: TrainingConfig;
  /** The ids one after another, or the puzzles themselves (from the player's own games). */
  puzzles: string | Puzzle[];
  own?: boolean;
  status: SessionStatus;
  cycle: number;
  index: number;
  correct: number;
  incorrect: number;
  ms: number;
  puzzleMs: number;
  failed: boolean;
  results: CycleResult[];
  /**
   * The puzzles done in the running cycle, in their order: the time in ms plus one, below zero for a missed one. In one text, because the
   * database takes twice the room for a list of numbers.
   */
  done: string;
  /** The same for the cycle that has just ended, while its result (and the review of its misses) is on the screen. */
  last?: string;
}

interface Gone {
  at: number;
  gone: true;
}

export type SavedSets = Record<string, SavedSet | Gone>;

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

const whole = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

function isSet(value: unknown): value is SavedSet {
  if (!isObject(value)) return false;
  const v = value as Partial<SavedSet>;
  const puzzles = typeof v.puzzles === 'string' ? v.puzzles.length >= ID_LENGTH && v.puzzles.length % ID_LENGTH === 0 && /^[A-Za-z0-9]+$/.test(v.puzzles) : Array.isArray(v.puzzles) && v.puzzles.length > 0;
  return (
    puzzles &&
    typeof v.id === 'string' &&
    whole(v.at) &&
    isObject(v.config) &&
    whole(v.config.totalCycles) &&
    typeof v.config.difficulty === 'string' &&
    ['training', 'cycle_complete', 'all_complete'].includes(v.status as string) &&
    [v.cycle, v.index, v.correct, v.incorrect, v.ms, v.puzzleMs].every(whole) &&
    Array.isArray(v.results) &&
    typeof v.done === 'string'
  );
}

/** What is kept, without anything that can not be read. */
export function parseSavedSets(value: unknown): SavedSets {
  if (!isObject(value)) return {};
  const out: SavedSets = {};
  for (const [id, entry] of Object.entries(value)) {
    if (isObject(entry) && entry.gone === true && whole(entry.at)) out[id] = { at: entry.at, gone: true };
    else if (isSet(entry) && entry.id === id) out[id] = entry;
  }
  return out;
}

/** Two copies of the same account's sets: of each set the newer one, a deleted one too. */
export function mergeSavedSets(a: unknown, b: unknown): SavedSets {
  const left = parseSavedSets(a);
  const right = parseSavedSets(b);
  const out: SavedSets = {};
  for (const id of [...new Set([...Object.keys(left), ...Object.keys(right)])].sort()) {
    const [x, y] = [left[id], right[id]];
    out[id] = !x ? y : !y ? x : y.at > x.at || (y.at === x.at && 'gone' in y) ? y : x;
  }
  const gone = Object.entries(out).filter(([, entry]) => 'gone' in entry).sort(([, x], [, y]) => y.at - x.at);
  const newest = gone[0]?.[1].at ?? 0;
  gone.forEach(([id, entry], i) => {
    if (i >= GONE_KEPT || newest - entry.at > GONE_KEPT_MS) delete out[id];
  });
  return out;
}

const pack = (attempts: PuzzleAttempt[] | undefined, puzzles: Puzzle[]): string | null =>
  attempts && attempts.length <= puzzles.length && attempts.every((a, i) => a.id === puzzles[i].puzzleId) ? attempts.map((a) => (a.ms + 1) * (a.failed ? -1 : 1)).join(' ') : null;

const unpack = (text: string, puzzles: Puzzle[]): PuzzleAttempt[] => (text ? text.split(' ').map(Number) : []).filter(Number.isFinite).slice(0, puzzles.length).map((n, i) => ({ id: puzzles[i].puzzleId, failed: n < 0, ms: Math.max(0, Math.abs(n) - 1) }));

/** The set of a run: a review of a few puzzles stands for the run it was started from. Null for a review that has none. */
export function setOf(session: TrainingSession): TrainingSession | null {
  return session.review ? (session.resume ?? null) : session;
}

export function toSavedSet(session: TrainingSession, at: number): SavedSet {
  const short = !session.own && session.puzzles.every((p) => p.puzzleId.length === ID_LENGTH);
  const lastAttempts = session.status === 'training' ? null : pack(session.cycleResults[session.cycleResults.length - 1]?.attempts, session.puzzles);
  return {
    id: session.id,
    at,
    config: session.config,
    puzzles: short ? session.puzzles.map((p) => p.puzzleId).join('') : session.puzzles,
    ...(session.own ? { own: true } : {}),
    status: session.status,
    cycle: session.currentCycle,
    index: session.currentPuzzleIndex,
    correct: session.cycleCorrect,
    incorrect: session.cycleIncorrect,
    ms: Math.round(session.cycleElapsedMs),
    puzzleMs: Math.round(session.puzzleElapsedMs),
    failed: session.currentPuzzleFailed,
    results: session.cycleResults.map(({ attempts: _attempts, ...result }) => result),
    done: pack(session.cycleAttempts, session.puzzles) ?? '',
    ...(lastAttempts ? { last: lastAttempts } : {}),
  };
}

export const puzzleIds = (set: SavedSet): string[] => (typeof set.puzzles === 'string' ? (set.puzzles.match(/.{5}/g) ?? []) : set.puzzles.map((p) => p.puzzleId));

/** The run a saved set goes on as. `puzzles`: the puzzles of its ids, in their order. */
export function toSession(set: SavedSet, puzzles: Puzzle[]): TrainingSession {
  return {
    id: set.id,
    config: set.config,
    puzzles,
    ...(set.own ? { own: true } : {}),
    status: set.status,
    currentCycle: set.cycle,
    currentPuzzleIndex: Math.min(set.index, puzzles.length - 1),
    cycleCorrect: set.correct,
    cycleIncorrect: set.incorrect,
    cycleElapsedMs: set.ms,
    puzzleElapsedMs: set.puzzleMs,
    currentPuzzleFailed: set.failed === true,
    cycleResults: set.results.map((result, i) => (set.last && i === set.results.length - 1 ? { ...result, attempts: unpack(set.last, puzzles) } : result)),
    cycleAttempts: unpack(set.done, puzzles),
  };
}

const place = (s: { cycle: number; status: SessionStatus; index: number }) => s.cycle * 1e6 + (s.status === 'training' ? s.index : 1e5);

/** The set in progress here, played further on another device: the run from there. Null when it was not. */
export function playedFurther(session: TrainingSession, sets: SavedSets): TrainingSession | null {
  const saved = sets[session.id];
  if (!saved || 'gone' in saved || session.review) return null;
  if (puzzleIds(saved).length !== session.puzzles.length) return null;
  return place(saved) > place({ cycle: session.currentCycle, status: session.status, index: session.currentPuzzleIndex }) ? toSession(saved, session.puzzles) : null;
}

// ---- In the browser ----

export function loadSavedSets(): SavedSets {
  try {
    return parseSavedSets(JSON.parse(localStorage.getItem(SAVED_SETS_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

/** The sets to go on with, the one played last first. */
export function listSavedSets(sets: SavedSets = loadSavedSets()): SavedSet[] {
  return Object.values(sets)
    .filter((entry): entry is SavedSet => !('gone' in entry))
    .sort((a, b) => b.at - a.at);
}

function write(sets: SavedSets): boolean {
  const raw = JSON.stringify(sets);
  if (raw.length > SAVED_SETS_BYTES) return false;
  try {
    localStorage.setItem(SAVED_SETS_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

/** Saves the set of this run, or writes its place again. False when there is no room for it. */
export function saveSet(session: TrainingSession, now = Date.now()): boolean {
  const set = setOf(session);
  return !!set && write(mergeSavedSets({ ...loadSavedSets(), [set.id]: toSavedSet(set, now) }, null));
}

/** Writes the place of a saved set again, when this run is further than what is kept (a tab left open must not take back what was played elsewhere). */
export function keepPlace(session: TrainingSession | null, now = Date.now()): void {
  const set = session && setOf(session);
  const kept = set && loadSavedSets()[set.id];
  if (!set || !kept || 'gone' in kept) return;
  if (place({ cycle: set.currentCycle, status: set.status, index: set.currentPuzzleIndex }) > place(kept)) saveSet(set, now);
}

export function isSaved(session: TrainingSession | null): boolean {
  const set = session && setOf(session);
  const entry = set && loadSavedSets()[set.id];
  return !!entry && !('gone' in entry);
}

export function deleteSet(id: string, now = Date.now()): void {
  write(mergeSavedSets({ ...loadSavedSets(), [id]: { at: now, gone: true } }, null));
}
