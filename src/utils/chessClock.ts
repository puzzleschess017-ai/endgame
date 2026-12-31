// The chess clock (src/pages/ChessClockPage.tsx): two times, of which one runs. Everything is worked out from the moment
// the running side began, never by counting ticks, so a slow phone or a hidden tab loses no time.

export interface TimeControl {
  /** Minutes for each player. */
  minutes: number;
  /** Seconds added after every move. */
  increment: number;
}

/** The usual time controls, from bullet to classical. */
export const CLOCK_PRESETS: readonly TimeControl[] = [
  { minutes: 1, increment: 0 },
  { minutes: 2, increment: 1 },
  { minutes: 3, increment: 0 },
  { minutes: 3, increment: 2 },
  { minutes: 5, increment: 0 },
  { minutes: 5, increment: 3 },
  { minutes: 10, increment: 0 },
  { minutes: 10, increment: 5 },
  { minutes: 15, increment: 10 },
  { minutes: 30, increment: 0 },
  { minutes: 60, increment: 0 },
  { minutes: 90, increment: 30 },
];

export const MAX_MINUTES = 180;
export const MAX_INCREMENT = 60;
export const DEFAULT_CONTROL: TimeControl = { minutes: 5, increment: 3 };

export type Side = 0 | 1;

export interface ClockState {
  control: TimeControl;
  /** Milliseconds left on each side at `since` (the side that does not run: simply left). */
  left: [number, number];
  /** Moves made by each side. */
  moves: [number, number];
  /** Whose time runs; null before the first press. */
  turn: Side | null;
  /** When the running side began, or null while the clock stands. */
  since: number | null;
}

const other = (side: Side): Side => (side === 0 ? 1 : 0);

export function newClock(control: TimeControl): ClockState {
  const ms = control.minutes * 60_000;
  return { control, left: [ms, ms], moves: [0, 0], turn: null, since: null };
}

export function timeLeft(clock: ClockState, side: Side, now: number): number {
  const ran = clock.turn === side && clock.since !== null ? Math.max(0, now - clock.since) : 0;
  return Math.max(0, clock.left[side] - ran);
}

/** The side whose time is over, or null. */
export function flagged(clock: ClockState, now: number): Side | null {
  return timeLeft(clock, 0, now) === 0 ? 0 : timeLeft(clock, 1, now) === 0 ? 1 : null;
}

/** A side has moved and taps its half: its time stops (and gets the added seconds) and the other one runs. The first tap only starts the other side. */
export function press(clock: ClockState, side: Side, now: number): ClockState {
  if (flagged(clock, now) !== null) return clock;
  if (clock.turn === null) return { ...clock, turn: other(side), since: now };
  if (clock.turn !== side || clock.since === null) return clock;
  const left: [number, number] = [...clock.left];
  const moves: [number, number] = [...clock.moves];
  left[side] = timeLeft(clock, side, now) + clock.control.increment * 1000;
  moves[side] += 1;
  return { ...clock, left, moves, turn: other(side), since: now };
}

export function pause(clock: ClockState, now: number): ClockState {
  if (clock.turn === null || clock.since === null) return clock;
  const left: [number, number] = [...clock.left];
  left[clock.turn] = timeLeft(clock, clock.turn, now);
  return { ...clock, left, since: null };
}

export function resume(clock: ClockState, now: number): ClockState {
  return clock.turn === null || clock.since !== null || flagged(clock, now) !== null ? clock : { ...clock, since: now };
}

/** "5:00", "1:30:00", and with tenths in the last ten seconds: "9.4". Rounded up, so 0:00 shows only when the time is over. */
export function formatClock(ms: number): string {
  if (ms > 0 && ms < 10_000) return (Math.ceil(ms / 100) / 10).toFixed(1);
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** "Blitz", by the length of a game of 40 moves, as Lichess counts it. */
export function speedName({ minutes, increment }: TimeControl): string {
  const seconds = minutes * 60 + increment * 40;
  return seconds < 180 ? 'Bullet' : seconds < 480 ? 'Blitz' : seconds < 1500 ? 'Rapid' : 'Classical';
}

export const CLOCK_STORAGE_KEY = 'ctg_clock_v1';

/** The time chosen last, in this browser. */
export function loadControl(): TimeControl {
  try {
    const value = JSON.parse(localStorage.getItem(CLOCK_STORAGE_KEY) ?? 'null') as Partial<TimeControl> | null;
    const { minutes, increment } = value ?? {};
    if (Number.isInteger(minutes) && Number.isInteger(increment) && minutes! >= 1 && minutes! <= MAX_MINUTES && increment! >= 0 && increment! <= MAX_INCREMENT) {
      return { minutes: minutes!, increment: increment! };
    }
  } catch {
    // nothing saved, or storage is blocked
  }
  return DEFAULT_CONTROL;
}

export function saveControl(control: TimeControl): void {
  try {
    localStorage.setItem(CLOCK_STORAGE_KEY, JSON.stringify(control));
  } catch {
    // storage is blocked: the choice lasts until the page is closed
  }
}
