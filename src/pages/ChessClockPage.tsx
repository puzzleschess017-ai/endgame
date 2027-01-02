// A chess clock for a game over the board: choose the time, put the phone (or the laptop) between the two players, and
// everybody taps the own half after a move. The clock itself is in utils/chessClock.ts; it covers the whole window.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Pause, Play, Plus, RotateCcw, X } from '../components/icons';
import AppShell from '../components/AppShell';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '../components/panelUi';
import {
  CLOCK_PRESETS,
  flagged,
  formatClock,
  loadControl,
  MAX_INCREMENT,
  MAX_MINUTES,
  newClock,
  pause,
  press,
  resume,
  saveControl,
  speedName,
  timeLeft,
  type ClockState,
  type Side,
  type TimeControl,
} from '../utils/chessClock';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';

const PATH = '/chess-clock';
const TICK_MS = 50;
/** One warning sound for each side when this much is left. */
const LOW_MS = 10_000;

/** The next value of a stepper: small steps for small numbers. */
function stepped(value: number, up: boolean, steps: Array<[below: number, step: number]>, min: number, max: number): number {
  const step = steps.find(([below]) => (up ? value < below : value <= below))?.[1] ?? 1;
  return Math.min(max, Math.max(min, value + (up ? step : -step)));
}
const MINUTE_STEPS: Array<[number, number]> = [[10, 1], [60, 5], [Infinity, 10]];
const SECOND_STEPS: Array<[number, number]> = [[5, 1], [Infinity, 5]];

function Stepper({ label, value, onStep, id }: { label: string; value: number; onStep: (up: boolean) => void; id: string }) {
  const button = 'w-11 h-11 shrink-0 rounded-xl border border-white/20 bg-[#0d0d0d] hover:border-white text-white flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';
  return (
    <div className="flex items-center justify-between gap-3" role="group" aria-label={label}>
      <span className="text-sm font-semibold text-white leading-snug">{label}</span>
      <span className="flex items-center gap-1.5" dir="ltr">
        <button type="button" onClick={() => onStep(false)} className={button} aria-label="Less" data-testid={`${id}-less`}>
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <output className="w-14 text-center text-2xl font-bold text-white tabular-nums" data-testid={id}>
          {value}
        </output>
        <button type="button" onClick={() => onStep(true)} className={button} aria-label="More" data-testid={`${id}-more`}>
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

/** The screen stays on while the clock runs (where the browser can do it). */
function useScreenOn(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: { release: () => Promise<void> } | null = null;
    let over = false;
    const ask = () => {
      const wakeLock = (navigator as unknown as { wakeLock?: { request: (kind: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      if (!wakeLock || document.visibilityState !== 'visible') return;
      wakeLock.request('screen').then(
        (got) => {
          if (over) void got.release();
          else lock = got;
        },
        () => {},
      );
    };
    ask();
    // The browser lets go of it when the page is hidden.
    document.addEventListener('visibilitychange', ask);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release().catch(() => {});
    };
  }, [on]);
}

function Clock({ control, onClose }: { control: TimeControl; onClose: () => void }) {
  const [clock, setClock] = useState<ClockState>(() => newClock(control));
  const [now, setNow] = useState(() => Date.now());
  const running = clock.since !== null;
  const fallen = flagged(clock, now);
  const warned = useRef<[boolean, boolean]>([false, false]);
  const clockRef = useRef(clock);
  clockRef.current = clock;

  useScreenOn(running && fallen === null);

  useEffect(() => {
    if (!running || fallen !== null) return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [running, fallen]);

  // Nothing behind the clock moves.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  useEffect(() => {
    if (fallen === null) return;
    playMoveSound('error');
    navigator.vibrate?.(400);
  }, [fallen]);

  const low = clock.turn !== null && running && timeLeft(clock, clock.turn, now) <= LOW_MS;
  useEffect(() => {
    if (!low || clock.turn === null || warned.current[clock.turn]) return;
    warned.current[clock.turn] = true;
    playMoveSound('check');
  }, [low, clock.turn]);

  const tap = useCallback((side: Side) => {
    const at = Date.now();
    const next = press(clockRef.current, side, at);
    if (next === clockRef.current) return;
    playMoveSound('move');
    clockRef.current = next;
    setNow(at);
    setClock(next);
  }, []);
  const stop = useCallback(() => {
    const at = Date.now();
    setNow(at);
    setClock((c) => pause(c, at));
  }, []);
  const goOn = () => {
    const at = Date.now();
    setNow(at);
    setClock((c) => resume(c, at));
  };
  const again = () => {
    warned.current = [false, false];
    setNow(Date.now());
    setClock(newClock(control));
  };

  // On a computer Space is the button of the clock, whoever is to move; Escape stops it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return stop();
      if (e.key !== ' ' || (e.target as HTMLElement | null)?.closest('[data-clock-bar]')) return;
      e.preventDefault();
      if (!e.repeat) tap(clockRef.current.turn ?? 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stop, tap]);

  const half = (side: Side) => {
    const left = timeLeft(clock, side, now);
    const text = formatClock(left);
    const mine = clock.turn === side;
    const lost = fallen === side;
    const look = lost
      ? 'bg-[#e5484d] text-white'
      : mine && running && fallen === null
        ? left <= LOW_MS
          ? 'bg-amber-300 text-[#0d0d0d]'
          : 'bg-[#39ff88] text-[#0d0d0d]'
        : mine
          ? 'bg-[#1d3326] text-white'
          : 'bg-[#1c1c1c] text-white/85';
    return (
      <button
        type="button"
        // At once with the finger, not when it leaves the screen: that is a tenth of a second. A click without a pointer comes from a screen reader.
        onPointerDown={(e) => e.button === 0 && tap(side)}
        onClick={(e) => e.detail === 0 && tap(side)}
        className={`flex-1 min-w-0 min-h-0 flex flex-col items-center justify-center gap-[2vmin] select-none touch-none transition-colors duration-100 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white cursor-pointer ${side === 0 ? 'portrait:rotate-180' : ''} ${look}`}
        data-testid={`clock-${side}`}
        data-running={mine && running && fallen === null}
      >
        <span
          className={`font-extrabold leading-none tabular-nums tracking-tight ${text.length > 5 ? 'portrait:text-[min(21vw,20vh)] landscape:text-[min(10.5vw,34vh)]' : 'portrait:text-[min(31vw,24vh)] landscape:text-[min(16vw,42vh)]'}`}
          dir="ltr"
          role="timer"
          data-testid={`clock-time-${side}`}
        >
          {text}
        </span>
        <span className="px-4 text-[clamp(15px,3.6vmin,24px)] font-semibold opacity-80">
          {lost ? 'Time is up' : clock.turn === null ? 'Tap when you have moved' : `Moves: ${clock.moves[side]}`}
        </span>
      </button>
    );
  };

  // Three of them fit beside each other on a narrow phone in every language: there the icon stands over the word.
  const small = 'h-12 min-w-12 px-4 max-sm:portrait:flex-col max-sm:portrait:gap-0 max-sm:portrait:text-xs whitespace-nowrap rounded-xl border border-white/25 hover:border-white text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';
  return createPortal(
    <div className="fixed inset-0 z-[200] h-dvh bg-[#0a0a0a] flex portrait:flex-col landscape:flex-row" role="dialog" aria-modal="true" aria-label="Chess Clock" data-testid="clock">
      {half(0)}
      <div className="shrink-0 flex landscape:flex-col items-center justify-center gap-2.5 p-2.5" data-clock-bar data-testid="clock-bar">
        {running && fallen === null ? (
          <button type="button" onClick={stop} className={small} data-testid="clock-pause">
            <Pause className="w-5 h-5" aria-hidden="true" /> Pause
          </button>
        ) : (
          <>
            {clock.turn !== null && fallen === null && (
              <button type="button" onClick={goOn} className={`${small} !bg-[#39ff88] !text-[#0d0d0d] !border-transparent`} data-testid="clock-resume">
                <Play className="w-5 h-5" aria-hidden="true" /> Continue
              </button>
            )}
            {clock.turn !== null && (
              <button type="button" onClick={again} className={small} data-testid="clock-again">
                <RotateCcw className="w-5 h-5" aria-hidden="true" /> Start again
              </button>
            )}
            <button type="button" onClick={onClose} className={small} data-testid="clock-close">
              <X className="w-5 h-5" aria-hidden="true" /> Close
            </button>
          </>
        )}
      </div>
      {half(1)}
    </div>,
    document.body,
  );
}

export default function ChessClockPage() {
  const [username] = useState(() => readSavedUsername());
  const [control, setControl] = useState<TimeControl>(loadControl);
  const [open, setOpen] = useState(false);

  useEffect(() => setPageTitle('Chess Clock Online: Free for Phone and Computer | Chess Tactics Guide'), []);

  const choose = (next: TimeControl) => {
    setControl(next);
    saveControl(next);
  };

  return (
    <AppShell username={username}>
      <div className="w-full max-w-[640px] mx-auto" data-testid="clock-setup">
        <div className={`${CARD_CLASS} max-sm:!p-4 max-sm:!gap-3.5`}>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Chess Clock</h1>
            <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed"><span>Put the phone between you and tap your side after every move.</span> <span className="max-lg:hidden">On a computer, press Space.</span></p>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2" role="group" aria-label="Time" data-testid="clock-presets">
            {CLOCK_PRESETS.map((preset) => {
              const active = preset.minutes === control.minutes && preset.increment === control.increment;
              return (
                <button
                  key={`${preset.minutes}+${preset.increment}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => choose(preset)}
                  className={`min-w-0 rounded-xl border px-0.5 py-2 sm:py-2.5 flex flex-col items-center gap-0.5 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] ${
                    active ? 'bg-[#39ff88] border-[#39ff88] text-[#0d0d0d]' : 'bg-[#0d0d0d] border-white/20 hover:border-white text-white'
                  }`}
                >
                  <span className="text-lg font-bold leading-tight tabular-nums" dir="ltr">{`${preset.minutes}+${preset.increment}`}</span>
                  <span className={`max-w-full truncate text-[11px] sm:text-xs font-semibold ${active ? 'text-[#0d0d0d]/75' : 'text-white/60'}`}>{speedName(preset)}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-2 sm:gap-6">
            <Stepper id="clock-minutes" label="Minutes each" value={control.minutes} onStep={(up) => choose({ ...control, minutes: stepped(control.minutes, up, MINUTE_STEPS, 1, MAX_MINUTES) })} />
            <Stepper id="clock-increment" label="Seconds per move" value={control.increment} onStep={(up) => choose({ ...control, increment: stepped(control.increment, up, SECOND_STEPS, 0, MAX_INCREMENT) })} />
          </div>
          <button type="button" onClick={() => setOpen(true)} className={PRIMARY_BUTTON_CLASS} data-testid="clock-open">
            Open the clock
          </button>
        </div>
      </div>
      <PageFaq path={PATH} collapsible />
      {open && <Clock control={control} onClose={() => setOpen(false)} />}
    </AppShell>
  );
}
